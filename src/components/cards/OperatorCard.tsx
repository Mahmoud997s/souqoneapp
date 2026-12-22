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
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { lineHeightFor } from '../../constants/typography'
import { OPERATOR_ROLES } from '../../constants/operators'
import { CardSystem, getHomeStandardCardWidth } from '../../constants/cardSystem'
import { useListingContact } from '../../hooks/listing-detail/useListingContact'
import { useFavoriteToggle } from '../../hooks/listing-detail/useFavoriteToggle'
import { getOperatorTypeLabel, getEquipmentTypeLabel } from '../../utils/equipment-mappers'
import { PRICE_ON_REQUEST, formatPriceAmount } from '../../utils/numberFormat'
import { OperatorCardHeader } from './operator/OperatorCardHeader'
import { OperatorCardChips } from './operator/OperatorCardChips'
import { OperatorCardActions } from './operator/OperatorCardActions'
import { buildOperatorChips } from './operator/buildOperatorChips'
import { OperatorRowCard } from './operator/OperatorRowCard'
import { useCardDesign } from '../../context/CardDesignContext'
import { useAuthStore } from '../../store/authStore'
import { isOwnListing } from '../../utils/isOwnListing'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'
import type { UnifiedCardItem } from '../../types/unified-card.types'

export interface OperatorCardProps {
  item: UnifiedCardItem
  onPress?: () => void
  maxChips?: number
  actionMenu?: React.ReactNode
  ownerActions?: React.ReactNode
  fullWidth?: boolean
  compactBody?: boolean
  /**
   * v2 look only: 'strip' is the narrower card of the home's "مشغلين معدات" slider,
   * with the wage at the start of the buttons row (approved preview, Dec 13).
   */
  layout?: 'row' | 'strip'
}

function getWatermarkIconName(operatorType?: string | null): React.ComponentProps<typeof Ionicons>['name'] {
  const matched = OPERATOR_ROLES.find((role) => role.id === operatorType)
  return (matched?.icon as React.ComponentProps<typeof Ionicons>['name']) ?? 'construct-outline'
}

/**
 * OperatorCardContent
 * Holds every hook of the card. It always receives an item, so it has no early return
 * and runs the same hooks on every render.
 */
function OperatorCardContent({
  item,
  onPress,
  maxChips = 3,
  actionMenu,
  ownerActions,
  fullWidth = true,
  compactBody = false,
}: OperatorCardProps) {
  const operatorId = String(item.id || '')
  const name = item.sellerName || item.title || 'مشغل في سوق ون'
  const userAvatar = item.profileImageUrl || item.sellerAvatarUrl
  const images = item.images ?? []
  const isVerified = Boolean(item.isVerified)
  const isOnline = Boolean(item.isOnline)
  const isAvailableForWork = item.isAvailableForWork

  const locationDisplay = item.governorate || 'سلطنة عمان'

  const operatorType = item.operatorType
  const operatorTypeLabel = operatorType ? getOperatorTypeLabel(operatorType) : null

  const experienceYearsNum = item.experienceYears ?? 0
  const experienceText =
    experienceYearsNum > 0
      ? `${experienceYearsNum} سنوات خبرة`
      : null

  const equipmentTags = (item.equipmentTypes ?? []).map((t) => getEquipmentTypeLabel(t))

  const certsCount = item.certificationCount ?? 0
  const hasCertifications = certsCount > 0

  const averageRating = item.averageRating ?? 0
  const reviewCount = item.reviewCount ?? 0

  // Assemble chip badges using strict total budget (tighter cap for narrow slider slots)
  const effectiveMaxChips = compactBody ? Math.min(maxChips, 2) : maxChips
  const { chips: visibleChips, extraCount } = buildOperatorChips({
    operatorTypeLabel,
    experienceText,
    hasCertifications,
    equipmentTags,
    maxChips: effectiveMaxChips,
  })

  // The mapper picks the daily rate, then the hourly rate, and names the period in priceLabel.
  const ratePeriod = item.priceLabel
  const rate = item.price ?? 0
  const displayPrice =
    rate > 0 && ratePeriod
      ? `${formatPriceAmount(rate, item.currency)} / ${ratePeriod}`
      : item.priceText || PRICE_ON_REQUEST

  // Contact & Favorite actions (public mode only)
  const isOwnerMode = Boolean(actionMenu || ownerActions)
  const userId = useAuthStore((st) => st.user?.id)
  // Your own ad gets no contact or favorite buttons: the API refuses both for the owner.
  const showPublicActions = !isOwnerMode && !isOwnListing(item, userId)
  const contact = useListingContact(
    'OPERATOR_LISTING',
    operatorId,
    `/equipment/operators/${operatorId}`,
    name,
    { toastErrors: true }
  )

  const fav = useFavoriteToggle('OPERATOR_LISTING', operatorId, Boolean(item.isFavorite), {
    redirectPath: `/equipment/operators/${operatorId}`,
    title: name,
  })

  const handleCall = (e: GestureResponderEvent) => {
    e.stopPropagation?.()
    contact.call()
  }

  const handleWhatsApp = (e: GestureResponderEvent) => {
    e.stopPropagation?.()
    contact.whatsApp()
  }

  const handleChat = (e: GestureResponderEvent) => {
    e.stopPropagation?.()
    contact.chat()
  }

  const handleToggleFavorite = (e: GestureResponderEvent) => {
    e.stopPropagation?.()
    fav.toggle()
  }

  const isWhatsappEnabled = Boolean(item.whatsappEnabled)

  // The mapper writes the "on request" text into priceText when there is no rate, so a mapped
  // card always counts as having a price here and the price box keeps its coloured style.
  const hasExplicitPrice = rate > 0 || Boolean(item.priceText)
  const operatorTypeIcon = getWatermarkIconName(operatorType)

  return (
    <TouchableOpacity
      style={[
        s.card,
        fullWidth ? s.cardFull : s.cardFixed,
      ]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={`${name}، ${locationDisplay}، ${displayPrice}`}
      testID="operator-card"
    >
      <View style={s.watermarkWrap} pointerEvents="none">
        <Ionicons
          testID="operator-watermark-icon"
          name={operatorTypeIcon}
          size={72}
          color={Colors.primaryDark}
          style={s.watermarkIcon}
        />
      </View>

      <OperatorCardHeader
        operatorId={operatorId}
        name={name}
        avatarUrl={userAvatar}
        images={images}
        isVerified={isVerified}
        isOnline={isOnline}
        isAvailableForWork={isAvailableForWork}
        operatorTypeLabel={operatorTypeLabel}
        operatorTypeIcon={operatorTypeIcon}
        locationDisplay={locationDisplay}
        isOwnerMode={isOwnerMode}
        displayPrice={displayPrice}
        hasExplicitPrice={hasExplicitPrice}
        averageRating={averageRating}
        reviewCount={reviewCount}
        actionMenu={actionMenu}
        isFavorite={fav.isFavorite}
        onToggleFavorite={showPublicActions ? handleToggleFavorite : undefined}
        chipsNode={
          <OperatorCardChips
            chips={visibleChips}
            extraCount={extraCount}
          />
        }
      />

      {certsCount > 0 && (
        <View style={s.statsRow} testID="operator-stats-row">
          <View style={s.statItem} testID="operator-stat-certs">
            <Ionicons name="ribbon-outline" size={12} color={Colors.primary} />
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.statText}>{certsCount} شهادة</Text>
          </View>
        </View>
      )}

      {showPublicActions && (
        <OperatorCardActions
          onCall={handleCall}
          onWhatsApp={handleWhatsApp}
          onChat={handleChat}
          isWhatsappEnabled={isWhatsappEnabled}
        />
      )}

      {ownerActions && (
        <View testID="operator-card-owner-actions" style={s.ownerActionsWrap}>
          {ownerActions}
        </View>
      )}
    </TouchableOpacity>
  )
}

/**
 * OperatorCard
 * Unified operator card component serving all contexts (browse, landing, search, my-listings).
 * Strict token-only styling (no hex/rgba literals) with lightweight list performance (no GlassSurface/Svg).
 * The outer component only guards a missing item; the hooks live in OperatorCardContent.
 * When the card look is 'v2' (smart home flag on) it draws OperatorRowCard instead, so all
 * five places that show an operator switch together.
 */
function OperatorCardComponent(props: OperatorCardProps) {
  // The look is read before the item guard so the hook order never changes.
  const design = useCardDesign()
  if (!props.item) return null
  if (design === 'v2') return <OperatorRowCard {...props} />
  return <OperatorCardContent {...props} />
}

export const OperatorCard = React.memo(OperatorCardComponent, areCardPropsEqual)

const s = StyleSheet.create({
  card: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderRadius: CardSystem.radius.outer,
    padding: CardSystem.padding.dense,
    ...CardSystem.styles.border,
    ...CardSystem.styles.softShadow,
    marginBottom: Spacing.space3,
  },
  cardFull: {
    width: '100%',
  },
  cardFixed: {
    width: getHomeStandardCardWidth(Dimensions.get('window').width),
    alignSelf: 'flex-start',
  },
  watermarkWrap: {
    position: 'absolute',
    bottom: 6,
    end: 8,
  },
  watermarkIcon: {
    opacity: 0.05,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.space3,
    marginTop: Spacing.space2,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.space2,
    paddingVertical: 2,
  },
  statText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  ownerActionsWrap: {
    marginTop: Spacing.space2,
  },
})
