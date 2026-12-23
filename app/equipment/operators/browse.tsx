import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
  FlatList,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import Animated from 'react-native-reanimated'

import { Colors } from '../../../src/constants/colors'
import { Radius } from '../../../src/constants/radius'
import { Spacing } from '../../../src/constants/spacing'
import { BROWSE_LIST_VIRTUALIZATION_PROPS } from '../../../src/constants/listVirtualization'
import { OperatorCard } from '../../../src/components/cards/OperatorCard'
import { OperatorCardSkeleton } from '../../../src/components/cards/OperatorCardSkeleton'
import { LARGE_CARD_GAP } from '../../../src/components/cards/largeCardLayout'
import { useOperatorsInfinite, useMyOperators } from '../../../src/hooks/useEquipment'
import { useAuthStore } from '../../../src/store/authStore'
import { useDebounce } from '../../../src/hooks/useDebounce'
import { useScrollAwareNav } from '../../../src/hooks/useScrollAwareNav'
import { useOperatorNavigation } from '../../../src/hooks/useOperatorNavigation'
import { SkeletonPulse } from '../../../src/components/ui/SkeletonPulse'
import { EmptyState } from '../../../src/components/ui/EmptyState'
import { SectionFooterAction } from '../../../src/components/ui/SectionFooterAction'
import { CATEGORY_ICONS } from '../../../src/constants/categoryIcons'
import { BrowseHeader } from '../../../src/components/ui/BrowseHeader'
import { BrowseResultsBar } from '../../../src/components/ui/BrowseResultsBar'
import { StaleDataBanner } from '../../../src/components/listing-detail/StaleDataBanner'
import { getListErrorProps } from '../../../src/utils/getListErrorProps'
import { formatPriceRangeChipLabel } from '../../../src/utils/numberFormat'
import { itemsOfPages } from '../../../src/utils/pagedItems'
import { FilterGlassTokens } from '../../../src/constants/filterGlassTokens'
import { ListingTabs } from '../../../src/components/ui/ListingTabs'
import { QuickFilters, QuickFilterItem } from '../../../src/components/ui/QuickFilters'
import { CollapsibleSubHeader } from '../../../src/components/ui/CollapsibleSubHeader'
import { OperatorsFilterBottomSheet } from '../../../src/components/filters/OperatorsFilterBottomSheet'
import { OperatorSmartBanner } from '../../../src/components/operators/OperatorSmartBanner'
import { OperatorFAQ } from '../../../src/components/operators/OperatorFAQ'
import {
  OPERATOR_ROLE_TABS,
  AVAILABLE_EQUIPMENT,
  OPERATOR_EXPERIENCE_RANGES,
  AVAILABLE_NOW_FILTER_LABEL,
  normalizeOperatorEquipmentType,
} from '../../../src/constants/operators'
import { getEquipmentTypeLabel } from '../../../src/utils/equipment-mappers'
import { OperatorFilterState } from '../../../src/types/filters.types'
import { OperatorListing } from '../../../src/types/equipment.types'
import { useFilterLocations } from '../../../src/hooks/useFilterLocations'
import { EquipmentBottomBar } from '../../../src/components/equipment/EquipmentBottomBar'
import { UNIFIED_BOTTOM_BAR_HEIGHT } from '../../../src/components/navigation/UnifiedBottomBar'
import { useGlassSupport } from '../../../src/components/navigation/glassSupport'
import {
  buildOperatorQueryParams,
  clearOperatorFilter,
  mergeOperatorRouteParams,
} from '../../../src/utils/browse-filters/operatorsBrowseFilters'
import { UnifiedCardItem } from '../../../src/types/unified-card.types'

export { buildOperatorQueryParams } from '../../../src/utils/browse-filters/operatorsBrowseFilters'

const EQUIPMENT_TAB = 'equipment'
const OPERATORS_BROWSE_TABS = [...OPERATOR_ROLE_TABS, { id: EQUIPMENT_TAB, label: 'المعدات' }]

/** One more than a screen holds. */
const SKELETON_CARDS = [1, 2, 3, 4, 5]

export default function BrowseOperatorsScreen() {
  const insets = useSafeAreaInsets()
  const glassSupport = useGlassSupport()
  const { scrollHandler } = useScrollAwareNav()
  const { navigateToAddOperator } = useOperatorNavigation()
  const listRef = useRef<FlatList<UnifiedCardItem>>(null)
  const searchParams = useLocalSearchParams<{
    operatorType?: string;
    governorateId?: string;
    wilayaId?: string;
    availableNow?: string;
  }>()

  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 400)
  const [filters, setFilters] = useState<OperatorFilterState>({})
  const [isFilterVisible, setIsFilterVisible] = useState(false)
  const { governorates } = useFilterLocations()

  // G-07: Merge incoming route params into existing filter state without wiping selections
  useEffect(() => {
    setFilters((prev) => mergeOperatorRouteParams(prev, searchParams))
  }, [searchParams.operatorType, searchParams.governorateId, searchParams.wilayaId, searchParams.availableNow])

  // API Query (Passes all server-supported filters directly via pure module)
  const queryParams = useMemo(() => {
    return buildOperatorQueryParams(debouncedSearch, filters)
  }, [debouncedSearch, filters])

  // G-06: Scroll to top on filter / query change
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, [queryParams])

  const {
    data,
    isLoading,
    isError,
    error,
    isRefetchError,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useOperatorsInfinite(queryParams)

  const { isLoggedIn } = useAuthStore()
  const { data: myOperators } = useMyOperators(!!isLoggedIn)
  const myOperatorProfile = useMemo(() => {
    if (!myOperators || myOperators.length === 0) return null
    return myOperators[0]
  }, [myOperators])

  // Raw items from API
  const rawOperators = useMemo(() => itemsOfPages(data?.pages, (page) => page.items), [data])

  // Filtered and paginated directly from the server
  const operators = rawOperators

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (filters.operatorType && filters.operatorType !== 'all') count++
    if (filters.equipmentType) count++
    if (filters.governorateId) count++
    if (filters.wilayaId) count++
    if (filters.experienceLevel || filters.minExperience !== undefined || filters.maxExperience !== undefined) count++
    if (filters.dailyRateMin !== undefined || filters.dailyRateMax !== undefined) count++
    if (filters.isPriceNegotiable) count++
    if (filters.availableNow) count++
    if (filters.sortBy && filters.sortBy !== 'createdAt_desc') count++
    return count
  }, [filters])

  const handleClearAll = useCallback(() => {
    setSearchQuery('')
    setFilters({})
  }, [])

  // Complete Set of Quick Filter Pills (Always visible & interactive)
  const quickFilterItems: QuickFilterItem[] = useMemo(() => {
    // 1. Equipment Category
    const selectedEquipmentCode = normalizeOperatorEquipmentType(filters.equipmentType)
    const selectedEquipment = AVAILABLE_EQUIPMENT.find(
      (e) => e.id === (selectedEquipmentCode ?? filters.equipmentType)
    )
    const equipmentLabel = selectedEquipment
      ? selectedEquipment.label
      : filters.equipmentType
        ? getEquipmentTypeLabel(filters.equipmentType)
        : 'نوع المعدة'

    // 2. Location
    let locationLabel = 'المحافظة'
    if (filters.governorateId) {
      const govObj = governorates.find((g) => g.id === filters.governorateId)
      locationLabel = govObj ? govObj.nameAr : filters.governorateName || 'المحافظة'
    }

    // 3. Experience
    let experienceLabel = 'الخبرة'
    const selectedExp = OPERATOR_EXPERIENCE_RANGES.find((e) => e.id === filters.experienceLevel)
    if (selectedExp) {
      experienceLabel = selectedExp.label
    } else if (filters.minExperience !== undefined && filters.maxExperience !== undefined) {
      experienceLabel = `${filters.minExperience}-${filters.maxExperience} سنوات`
    } else if (filters.minExperience !== undefined) {
      experienceLabel = `+${filters.minExperience} سنوات`
    }

    // 4. Rate
    const effectiveRateMax =
      filters.dailyRateMax !== undefined && filters.dailyRateMax < 150 ? filters.dailyRateMax : undefined
    const rateLabel = formatPriceRangeChipLabel(filters.dailyRateMin, effectiveRateMax, 'الأجر', 'ر.ع')

    // 5. Negotiable Price
    const negotiableLabel = filters.isPriceNegotiable ? 'قابل للتفاوض' : 'التفاوض'

    // 7. Sort
    let sortLabel = 'الترتيب'
    if (filters.sortBy) {
      if (filters.sortBy === 'experienceYears_desc') sortLabel = 'الأعلى خبرة'
      else if (filters.sortBy === 'dailyRate_asc') sortLabel = 'الأقل سعراً'
      else if (filters.sortBy === 'dailyRate_desc') sortLabel = 'الأعلى سعراً'
      else if (filters.sortBy === 'createdAt_desc') sortLabel = 'الأحدث'
    }

    return [
      {
        id: 'category',
        label: equipmentLabel,
        icon: 'construct-outline',
        isActive: !!filters.equipmentType,
      },
      {
        id: 'availableNow',
        label: AVAILABLE_NOW_FILTER_LABEL,
        icon: 'flash-outline',
        isActive: filters.availableNow === true,
      },
      {
        id: 'city',
        label: locationLabel,
        icon: 'location-outline',
        isActive: !!filters.governorateId || !!filters.wilayaId,
      },
      {
        id: 'experience',
        label: experienceLabel,
        icon: 'shield-checkmark-outline',
        isActive: !!filters.experienceLevel || filters.minExperience !== undefined || filters.maxExperience !== undefined,
      },
      {
        id: 'rate',
        label: rateLabel,
        icon: 'wallet-outline',
        isActive: filters.dailyRateMin !== undefined || (filters.dailyRateMax !== undefined && filters.dailyRateMax < 150),
      },
      {
        id: 'negotiable',
        label: negotiableLabel,
        icon: 'pricetag-outline',
        isActive: !!filters.isPriceNegotiable,
      },
      {
        id: 'sort',
        label: sortLabel,
        icon: 'swap-vertical-outline',
        isActive: !!filters.sortBy && filters.sortBy !== 'createdAt_desc',
      },
    ]
  }, [filters, governorates])

  const handleClearQuickFilter = useCallback((id: string) => {
    setFilters((prev) => clearOperatorFilter(prev, id))
  }, [])

  const handleEditOperatorProfile = useCallback((profileId: string) => {
    router.push({ pathname: '/equipment/operators/edit/[id]', params: { id: profileId } })
  }, [])

  const itemPressHandlersRef = useRef<Map<string, () => void>>(new Map())
  const getItemPressHandler = useCallback((id: string) => {
    let handler = itemPressHandlersRef.current.get(id)
    if (!handler) {
      handler = () => router.push({ pathname: '/equipment/operators/[id]', params: { id } })
      itemPressHandlersRef.current.set(id, handler)
    }
    return handler
  }, [])

  const keyExtractor = useCallback((item: UnifiedCardItem) => item.id, [])

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const renderItem = useCallback(
    ({ item }: { item: UnifiedCardItem }) => (
      <View style={s.cardWrapper}>
        <OperatorCard item={item} onPress={getItemPressHandler(item.id)} />
      </View>
    ),
    [getItemPressHandler]
  )

  const resultsCustomIcon = useMemo(
    () => (
      <MaterialCommunityIcons
        name="hard-hat"
        size={14}
        color={FilterGlassTokens.resultsBar.countIconColor}
      />
    ),
    []
  )

  const listHeaderComponent = useMemo(
    () => (
      <>
        {/* Modular Smart Banner */}
        <OperatorSmartBanner
          myOperatorProfile={myOperatorProfile}
          onJoinPress={navigateToAddOperator}
          onEditPress={handleEditOperatorProfile}
        />

        {/* Results Count Meta & Clear Filters Row */}
        <BrowseResultsBar
          resultsCount={operators.length}
          entityName="مشغل"
          availabilitySuffix="متاح"
          customIcon={resultsCustomIcon}
          activeFiltersCount={activeFiltersCount > 0 || searchQuery.length > 0 ? 1 : 0}
          onClearAll={handleClearAll}
          glassSupport={glassSupport}
        />

        {/* Skeleton Loading State */}
        {isLoading && (
          <SkeletonPulse>
            {SKELETON_CARDS.map((i) => (
              <View key={i} style={s.cardWrapper}>
                <OperatorCardSkeleton />
              </View>
            ))}
          </SkeletonPulse>
        )}
      </>
    ),
    [
      myOperatorProfile,
      navigateToAddOperator,
      handleEditOperatorProfile,
      operators.length,
      resultsCustomIcon,
      activeFiltersCount,
      searchQuery.length,
      handleClearAll,
      glassSupport,
      isLoading,
    ]
  )

  const listEmptyComponent = useMemo(() => {
    if (isLoading) return undefined

    if (isError && operators.length === 0) {
      const errorProps = getListErrorProps(error, 'تعذر تحميل المشغلين')
      return (
        <EmptyState
          testID="operators-browse-error-state"
          icon={errorProps.icon}
          iconColor={errorProps.iconColor}
          title={errorProps.title}
          subtitle={errorProps.subtitle}
          actionLabel={errorProps.actionLabel ?? 'إعادة المحاولة'}
          actionIcon="refresh-outline"
          onAction={() => refetch()}
        />
      )
    }

    return (
      <View style={s.emptyContainer}>
        <View style={s.emptyIconWrap}>
          <Ionicons name="people-outline" size={40} color={Colors.textMuted} />
        </View>
        <Text style={s.emptyTitle}>لا توجد نتائج مطابقة</Text>
        <Text style={s.emptySubtitle}>
          جرب تغيير الفلاتر أو كلمة البحث للعثور على نتائج أخرى
        </Text>
        {(searchQuery.length > 0 || activeFiltersCount > 0) && (
          <TouchableOpacity style={s.resetBtn} onPress={handleClearAll} activeOpacity={0.8}>
            <Ionicons name="refresh" size={14} color={Colors.primary} />
            <Text style={s.resetBtnTxt}>إعادة تعيين الكل</Text>
          </TouchableOpacity>
        )}
      </View>
    )
  }, [isLoading, isError, operators.length, error, refetch, searchQuery.length, activeFiltersCount, handleClearAll])

  const listFooterComponent = useMemo(
    () => (
      <>
        {isFetchingNextPage && (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 12 }} />
        )}
        {!isLoading && (
          <>
            <OperatorFAQ />
            <SectionFooterAction
              style={s.footer}
              bannerStyle={s.footerBanner}
              supportStyle={s.footerSupport}
              title="هل أنت مشغل معدات محترف؟"
              subtitle="سجل بروفايلك المهني الآن وتلق عروض عمل ومشاريع مجزية"
              buttonText="سجل كمشغل"
              iconImage={CATEGORY_ICONS.operators}
              onPress={navigateToAddOperator}
            />
          </>
        )}
      </>
    ),
    [isFetchingNextPage, isLoading, navigateToAddOperator]
  )

  return (
    <View style={s.root}>
      {/* ═══════════════ 1. COMPACT BROWSE HEADER ═══════════════ */}
      <BrowseHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="ابحث باسم المشغل، التخصص، أو المعدة..."
        activeFiltersCount={activeFiltersCount}
        onFilterPress={() => setIsFilterVisible(true)}
        glassSupport={glassSupport}
      />

      {/* ═══════════════ 2. SUB-HEADER: TABS & QUICK FILTERS ═══════════════ */}
      <CollapsibleSubHeader>
        <ListingTabs
          tabs={OPERATORS_BROWSE_TABS}
          activeTabId={filters.operatorType || 'all'}
          onChangeTab={(tabId: string) => {
            if (tabId === EQUIPMENT_TAB) {
              router.dismissTo('/equipment/browse')
              return
            }
            setFilters((prev) => ({
              ...prev,
              operatorType: tabId === 'all' ? undefined : (tabId as OperatorListing['operatorType']),
            }))
          }}
          onClearTab={() =>
            setFilters((prev) => ({
              ...prev,
              operatorType: undefined,
            }))
          }
          glassSupport={glassSupport}
        />

        <QuickFilters
          filters={quickFilterItems}
          onFilterPress={() => setIsFilterVisible(true)}
          onClearFilter={handleClearQuickFilter}
        />
      </CollapsibleSubHeader>

      {(isError || isRefetchError) && operators.length > 0 && (
        <StaleDataBanner
          onRetry={() => refetch()}
          isRefetching={isRefetching}
        />
      )}

      {/* ═══════════════ 3. MAIN LIST ═══════════════ */}
      <Animated.FlatList
        ref={listRef}
        {...BROWSE_LIST_VIRTUALIZATION_PROPS}
        data={operators}
        keyExtractor={keyExtractor}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={[
          s.listContent,
          {
            paddingTop: Spacing.space2,
            paddingBottom: UNIFIED_BOTTOM_BAR_HEIGHT + Math.max(insets.bottom, 12) + 8,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch()
            }}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={listHeaderComponent}
        renderItem={renderItem}
        ListEmptyComponent={listEmptyComponent}
        ListFooterComponent={listFooterComponent}
      />

      {/* ═══════════════ 4. FILTER BOTTOM SHEET (MATCHING CARS) ═══════════════ */}
      <OperatorsFilterBottomSheet
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        initialFilters={filters}
        onApplyFilters={(newFilters) => {
          setFilters(newFilters)
        }}
        resultsCount={operators.length}
      />

      <EquipmentBottomBar glassSupport={glassSupport} />
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.neutralSurface,
  },
  listContent: {
    paddingHorizontal: Spacing.space4,
  },
  // The list already keeps the side space that the footer adds on the other pages.
  footer: {
    marginTop: Spacing.space1,
  },
  footerBanner: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  footerSupport: {
    marginHorizontal: 0,
    marginBottom: Spacing.space2,
  },
  cardWrapper: {
    marginBottom: LARGE_CARD_GAP,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: Spacing.space4,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.infoSoftBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.space2,
  },
  emptyTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 20,
    color: Colors.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 12,
    backgroundColor: Colors.infoSoftBg,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.blueSoftBg,
  },
  resetBtnTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
