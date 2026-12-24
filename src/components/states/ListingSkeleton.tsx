import React from 'react'
import { View, StyleSheet, ScrollView } from 'react-native'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { BrandBar, useBrandBarHeight } from '../navigation/BrandBar'
import { BrandHeaderButton } from '../navigation/BrandHeader'
import { useGlassSupport } from '../navigation/glassSupport'
import { SkeletonPulse } from '../ui/SkeletonPulse'

/** The brand bar with its way back, over a listing that is still loading. */
function BackBar({ onBack }: { onBack: () => void }) {
  const glassSupport = useGlassSupport()
  return (
    <BrandBar
      testID="detail-skeleton-top-bar"
      start={<BrandHeaderButton testID="nav-back-button" label="الرجوع" icon="arrow-forward-outline" glassSupport={glassSupport} onPress={onBack} />}
    />
  )
}

/**
 * The shape of a listing while a screen opens it (the edit forms, a shared link): photo, title,
 * price, seller, text and the bar at the foot.
 */
export function ListingSkeleton({ onBack }: { onBack?: () => void }) {
  const barHeight = useBrandBarHeight()
  return (
    <View style={s.container} testID="detail-skeleton">
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.scrollContent, onBack ? { paddingTop: barHeight } : null]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      >
        <SkeletonPulse>
          {/* 1. Hero Gallery Block */}
          <View style={[s.galleryBlock, s.placeholder]} testID="skeleton-gallery-block" />

          <View style={s.bodyPadding}>
            {/* 2. Header Info Block */}
            <View style={s.headerBlock}>
              <View style={[s.titleLine, s.placeholder]} testID="skeleton-title-line" />
              <View style={[s.subTitleLine, s.placeholder]} />
              <View style={[s.priceBlock, s.placeholder]} testID="skeleton-price-block" />
              <View style={[s.locationLine, s.placeholder]} />
            </View>

            <View style={s.divider} />

            {/* 3. Seller Card Block */}
            <View style={s.sellerCard} testID="skeleton-seller-card">
              <View style={[s.avatarCircle, s.placeholder]} />
              <View style={s.sellerInfoCol}>
                <View style={[s.sellerNameLine, s.placeholder]} />
                <View style={[s.sellerBadgeLine, s.placeholder]} />
              </View>
            </View>

            <View style={s.divider} />

            {/* 4. Specifications & Description Block */}
            <View style={s.specsBlock}>
              <View style={[s.sectionTitleLine, s.placeholder]} />
              <View style={[s.descLineFull, s.placeholder]} />
              <View style={[s.descLineMid, s.placeholder]} />
              <View style={[s.descLineShort, s.placeholder]} />
            </View>
          </View>
        </SkeletonPulse>
      </ScrollView>

      {/* 5. Bottom Contact Bar Placeholder */}
      <View style={s.bottomBar} testID="skeleton-bottom-bar">
        <View style={[s.bottomButton, s.placeholder]} />
        <View style={[s.bottomButton, s.placeholder]} />
        <View style={[s.bottomButton, s.placeholder]} />
      </View>

      {onBack && <BackBar onBack={onBack} />}
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  placeholder: {
    backgroundColor: Colors.slateBorder,
  },
  galleryBlock: {
    width: '100%',
    height: 250,
  },
  bodyPadding: {
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space4,
  },
  headerBlock: {
    gap: Spacing.space2,
  },
  titleLine: {
    height: 20,
    width: '75%',
    borderRadius: Radius.sm,
  },
  subTitleLine: {
    height: 14,
    width: '45%',
    borderRadius: Radius.sm,
  },
  priceBlock: {
    height: 26,
    width: '35%',
    borderRadius: Radius.sm,
    marginTop: Spacing.space1,
  },
  locationLine: {
    height: 14,
    width: '50%',
    borderRadius: Radius.sm,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.space4,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.space4,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.space3,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  sellerInfoCol: {
    flex: 1,
    gap: Spacing.space2,
  },
  sellerNameLine: {
    height: 16,
    width: '60%',
    borderRadius: Radius.sm,
  },
  sellerBadgeLine: {
    height: 12,
    width: '40%',
    borderRadius: Radius.sm,
  },
  specsBlock: {
    gap: Spacing.space2,
  },
  sectionTitleLine: {
    height: 18,
    width: 110,
    borderRadius: Radius.sm,
    marginBottom: Spacing.space1,
  },
  descLineFull: {
    height: 12,
    width: '100%',
    borderRadius: Radius.sm,
  },
  descLineMid: {
    height: 12,
    width: '85%',
    borderRadius: Radius.sm,
  },
  descLineShort: {
    height: 12,
    width: '60%',
    borderRadius: Radius.sm,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: Colors.page,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.space4,
    gap: Spacing.space3,
  },
  bottomButton: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
  },
})
