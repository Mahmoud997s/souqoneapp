import React, { ReactNode } from 'react'
import { ActivityIndicator, RefreshControl, ScrollView, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { UnifiedCardItem } from '../../../types/unified-card.types'
import { cardKey } from '../../../utils/cardItemHelpers'
import { CardLink } from '../../cards/CardLink'
import { CardSkeletonList } from '../../cards/CardSkeletonList'
import { LARGE_CARD_GAP } from '../../cards/largeCardLayout'
import { PublicProfileListingVertical } from '../../../hooks/public-profile/publicProfileKeys'

const EMPTY_LABELS: Record<PublicProfileListingVertical, string> = {
  car: 'لا توجد سيارات حالياً',
  bus: 'لا توجد حافلات حالياً',
  equipment: 'لا توجد معدات حالياً',
  part: 'لا توجد قطع غيار حالياً',
  service: 'لا توجد خدمات حالياً',
}

export interface PublicProfileSectionListProps {
  contentContainerStyle?: StyleProp<ViewStyle>
  vertical: PublicProfileListingVertical
  header?: ReactNode
  items: UnifiedCardItem[]
  isLoading: boolean
  isError: boolean
  isRefreshing: boolean
  isFetchingNextPage: boolean
  hasNextPage: boolean
  onRefresh: () => void
  onRetry: () => void
  onLoadMore: () => void
  footer?: ReactNode
}

export function PublicProfileSectionList({
  vertical, header, items, isLoading, isError, isRefreshing, isFetchingNextPage, hasNextPage, contentContainerStyle,
  onRefresh, onRetry, onLoadMore, footer,
}: PublicProfileSectionListProps) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[s.content, contentContainerStyle]}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
    >
      {header}
      {isLoading
        ? <View accessibilityRole="progressbar" accessibilityLabel="جارٍ تحميل الإعلانات"><CardSkeletonList /></View>
        : isError && items.length === 0
          ? <View style={s.state}>
              <Text style={s.stateText} accessibilityRole="alert">تعذر تحميل الإعلانات</Text>
              <TouchableOpacity style={s.action} onPress={onRetry} accessibilityRole="button" accessibilityLabel="إعادة تحميل الإعلانات">
                <Text style={s.actionText}>إعادة المحاولة</Text>
              </TouchableOpacity>
            </View>
          : items.length === 0
            ? <View style={s.state}><Text style={s.stateText}>{EMPTY_LABELS[vertical]}</Text></View>
            : <View style={s.list}>{items.map((item) => <CardLink key={cardKey(item)} item={item} seller="hidden" />)}</View>}
      {!isLoading && isError && items.length > 0 && (
        <TouchableOpacity style={s.action} onPress={onRetry} accessibilityRole="button" accessibilityLabel="إعادة تحميل الإعلانات">
          <Text style={s.actionText}>إعادة المحاولة</Text>
        </TouchableOpacity>
      )}
      {!isLoading && !isError && hasNextPage && (
        <TouchableOpacity style={s.action} onPress={onLoadMore} disabled={isFetchingNextPage} accessibilityRole="button" accessibilityLabel="تحميل المزيد من الإعلانات">
          {isFetchingNextPage ? <ActivityIndicator color={Colors.white} /> : <Text style={s.actionText}>تحميل المزيد</Text>}
        </TouchableOpacity>
      )}
      {footer}
    </ScrollView>
  )
}

const s = StyleSheet.create({
  content: { gap: Spacing.space4, paddingBottom: Spacing.space6 },
  list: { gap: LARGE_CARD_GAP },
  state: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: Spacing.space3 },
  stateText: { fontFamily: 'Almarai_700Bold', fontSize: 15, lineHeight: 24, color: Colors.textMuted, textAlign: 'center' },
  action: { minHeight: Spacing.touch, alignSelf: 'center', minWidth: 150, paddingHorizontal: Spacing.space4, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill, backgroundColor: Colors.primary },
  actionText: { fontFamily: 'Almarai_700Bold', fontSize: 14, lineHeight: 20, color: Colors.white },
})
