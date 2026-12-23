import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';

import { useEquipmentInfinite } from '../../src/hooks/useEquipment';
import { useScrollAwareNav } from '../../src/hooks/useScrollAwareNav';
import { OMAN_LOCATIONS } from '../../src/constants/locations';
import { useFilterLocations } from '../../src/hooks/useFilterLocations';
import { EQUIPMENT_TYPES } from '../../src/utils/equipment-mappers';
import { EQUIPMENT_CONDITIONS, EQUIPMENT_DEAL_TYPES } from '../../src/constants/equipment';
import { BROWSE_LIST_VIRTUALIZATION_PROPS } from '../../src/constants/listVirtualization';
import {
  buildEquipmentQueryParams,
  clearEquipmentFilter,
  getEquipmentHoursLabel,
  getEquipmentYearRange,
  mergeEquipmentRouteParams,
  parseEquipmentInitialFilters,
  applyEquipmentFilter,
  EquipmentDropdownKind,
  EQUIPMENT_PRICE_RANGES,
  EQUIPMENT_YEAR_RANGES,
  EQUIPMENT_HOURS_RANGES,
  EquipmentFilterState,
} from '../../src/utils/browse-filters/equipmentBrowseFilters';
import { decodeSearchParam } from '../../src/utils/browse-filters/routeParams';
import { formatPriceRangeChipLabel } from '../../src/utils/numberFormat';

// Components
import { BrowseHeader } from '../../src/components/ui/BrowseHeader';
import { BrowseResultsBar } from '../../src/components/ui/BrowseResultsBar';
import { ListingTabs } from '../../src/components/ui/ListingTabs';
import { CollapsibleSubHeader } from '../../src/components/ui/CollapsibleSubHeader';
import { QuickFilters } from '../../src/components/ui/QuickFilters';
import { EquipmentVisualFilters } from '../../src/components/equipment/EquipmentVisualFilters';
import { ListingCard } from '../../src/components/cards/ListingCard';
import { LARGE_CARD_GAP } from '../../src/components/cards/largeCardLayout';
import { EquipmentFilterBottomSheet } from '../../src/components/filters/EquipmentFilterBottomSheet';
import { QuickFilterModal } from '../../src/components/filters/QuickFilterModal';
import { BrowseEmptyState } from '../../src/components/ui/BrowseEmptyState';
import { PaginationErrorRow } from '../../src/components/ui/PaginationErrorRow';
import { itemsOfPages } from '../../src/utils/pagedItems';
import { StaleDataBanner } from '../../src/components/listing-detail/StaleDataBanner';
import { EquipmentBottomBar } from '../../src/components/equipment/EquipmentBottomBar';
import { UNIFIED_BOTTOM_BAR_HEIGHT } from '../../src/components/navigation/UnifiedBottomBar';
import { useGlassSupport } from '../../src/components/navigation/glassSupport';
import { SectionFooterAction } from '../../src/components/ui/SectionFooterAction';
import { CATEGORY_ICONS } from '../../src/constants/categoryIcons';
import { UnifiedCardItem } from '../../src/types/unified-card.types';
import { navigateToEquipmentForm } from '../../src/components/ui/DraftResumePrompt';

// Constants
import { Colors } from '../../src/constants/colors';
import { Spacing } from '../../src/constants/spacing';
import { Radius } from '../../src/constants/radius';

type FilterState = EquipmentFilterState;

const OPERATORS_TAB = 'operators';
const EQUIPMENT_BROWSE_TABS = [
  ...EQUIPMENT_DEAL_TYPES.map((t) => ({ id: t.key, label: t.label })),
  { id: OPERATORS_TAB, label: 'المشغلين' },
];

const DROPDOWN_FILTERS: Array<{
  id: EquipmentDropdownKind;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}> = [
  { id: 'governorate', label: 'المدينة', icon: 'location-outline' },
  { id: 'category', label: 'نوع المعدة', icon: 'hardware-chip-outline' },
  { id: 'condition', label: 'الحالة', icon: 'construct-outline' },
  { id: 'price', label: 'السعر', icon: 'wallet-outline' },
  { id: 'year', label: 'سنة الصنع', icon: 'calendar-outline' },
  { id: 'hours', label: 'ساعات العمل', icon: 'time-outline' },
];



const CATEGORIES_ARRAY = Object.entries(EQUIPMENT_TYPES).map(([key, value]) => ({
  id: key,
  name: value.label,
}));

const CONDITIONS = EQUIPMENT_CONDITIONS.map((c) => ({
  id: c.id,
  name: c.label,
}));

const PRICE_RANGES = EQUIPMENT_PRICE_RANGES;
const YEAR_RANGES = EQUIPMENT_YEAR_RANGES;
const HOURS_RANGES = EQUIPMENT_HOURS_RANGES;

export default function EquipmentBrowseScreen() {
  const { governorates } = useFilterLocations();
  const insets = useSafeAreaInsets();
  const glassSupport = useGlassSupport();
  const { scrollHandler } = useScrollAwareNav();
  const searchParams = useLocalSearchParams<{
    type?: string;
    dealType?: string;
    equipmentType?: string;
    search?: string;
  }>();

  const listRef = useRef<FlatList<UnifiedCardItem>>(null);
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState(() => decodeSearchParam(searchParams.search));
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  
  const [filters, setFilters] = useState<FilterState>(() => parseEquipmentInitialFilters(searchParams));

  // G-07: Merge incoming route params into existing filter state without wiping selections
  useEffect(() => {
    setFilters((prev) => mergeEquipmentRouteParams(prev, searchParams));
  }, [searchParams.type, searchParams.dealType, searchParams.equipmentType]);

  // Synced on its own so a filter change in the route never resets what the user typed
  useEffect(() => {
    if (searchParams.search !== undefined) {
      setSearchQuery(decodeSearchParam(searchParams.search));
    }
  }, [searchParams.search]);
  
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<EquipmentDropdownKind | null>(null);

  const activeDropdownData = useMemo(() => {
    if (!activeDropdown) return null;

    switch (activeDropdown) {
      case 'governorate':
        return {
          title: 'المدينة',
          options: governorates.map((item) => ({
            // Ensures governorateId: item.id is used for location filters
            id: String(item.id),
            label: item.nameAr,
          })),
          selectedId: filters.governorateId ? String(filters.governorateId) : undefined,
        };
      case 'category':
        return {
          title: 'نوع المعدة',
          options: CATEGORIES_ARRAY.map((c) => ({ id: c.id, label: c.name })),
          selectedId: filters.equipmentType || filters.categoryId,
        };
      case 'condition':
        return {
          title: 'حالة المعدة',
          options: CONDITIONS.map((c) => ({ id: c.id, label: c.name })),
          selectedId: filters.condition || filters.conditionId,
        };
      case 'price':
        return {
          title: 'السعر',
          options: PRICE_RANGES.map((p) => ({ id: p.id, label: p.label })),
          selectedId: filters.priceId || (!filters.priceMax ? 'all' : undefined),
        };
      case 'year':
        return {
          title: 'سنة الصنع',
          options: YEAR_RANGES.map((y) => ({ id: y.id, label: y.label })),
          selectedId: getEquipmentYearRange(filters)?.id,
        };
      case 'hours':
        return {
          title: 'ساعات العمل',
          options: HOURS_RANGES.map((h) => ({ id: h.id, label: h.label })),
          selectedId: filters.hoursId || (!filters.hoursMax ? 'all' : undefined),
        };
      default:
        return null;
    }
  }, [activeDropdown, governorates, filters]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Combine query parameters - maps ONLY backend QueryEquipmentListingsDto fields using pure module
  const queryParams = useMemo(() => {
    return buildEquipmentQueryParams(filters, debouncedSearch);
  }, [debouncedSearch, filters]);

  // G-06: Scroll to top on filter / query change
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [queryParams]);

  // Fetch Listings
  const {
    data: infiniteData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    isRefetchError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useEquipmentInfinite(queryParams);

  const items = useMemo(() => itemsOfPages(infiniteData?.pages, (page) => page.items), [infiniteData]);
  const showSkeleton = isLoading || (isFetching && items.length === 0);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    const skipKeys = new Set(['priceId', 'categoryId', 'conditionId', 'hoursId']);
    Object.entries(filters).forEach(([key, val]) => {
      if (skipKeys.has(key)) return;
      if (val !== undefined && val !== '') count++;
    });
    return count;
  }, [filters]);

  const handleApplyFilters = useCallback((appliedFilters: FilterState) => {
    setFilters(appliedFilters);
  }, []);

  const handleClearAll = useCallback(() => {
    setFilters({});
    setSearchQuery('');
  }, []);

  const quickFilterItems = DROPDOWN_FILTERS.map(qf => {
    let isActive = false;
    let displayLabel = qf.label;

    if (qf.id === 'governorate') {
      isActive = !!filters.governorateId;
      if (isActive) displayLabel = governorates.find(g => g.id === filters.governorateId)?.nameAr || 'المدينة';
    } else if (qf.id === 'category') {
      isActive = !!filters.equipmentType;
      if (isActive) displayLabel = CATEGORIES_ARRAY.find(t => t.id === filters.equipmentType)?.name || qf.label;
    } else if (qf.id === 'condition') {
      isActive = !!filters.condition;
      if (isActive) displayLabel = CONDITIONS.find(t => t.id === filters.condition)?.name || qf.label;
    } else if (qf.id === 'price') {
      isActive = !!filters.priceMax || !!filters.priceMin;
      if (isActive) {
        const found = filters.priceId
          ? PRICE_RANGES.find(b => b.id === filters.priceId)
          : !filters.priceMin
            ? PRICE_RANGES.find(b => b.max === filters.priceMax?.toString())
            : undefined;
        displayLabel = found
          ? found.label
          : formatPriceRangeChipLabel(filters.priceMin, filters.priceMax, qf.label, 'ر.ع');
      }
    } else if (qf.id === 'year') {
      isActive = !!filters.yearMax || !!filters.yearMin;
      if (isActive) displayLabel = getEquipmentYearRange(filters)?.label ?? qf.label;
    } else if (qf.id === 'hours') {
      isActive = !!filters.hoursMax || !!filters.hoursMin;
      displayLabel = getEquipmentHoursLabel(filters) ?? qf.label;
    }

    return {
      id: qf.id,
      label: displayLabel,
      icon: qf.icon,
      isActive
    };
  });

  const handleClearQuickFilter = useCallback((id: string) => {
    setFilters((prev) => clearEquipmentFilter(prev, id));
  }, []);

  const handleSelectVisualFilter = useCallback((
    type: 'category' | 'make' | 'city' | 'price' | 'condition',
    valueId: string,
    valueName?: string,
    min?: number,
    max?: number,
    extraId?: number
  ) => {
    setFilters((prev) => {
      const newFilters = { ...prev };
      if (type === 'category') {
        if (newFilters.equipmentType === valueId || !valueId) {
          delete newFilters.equipmentType;
          delete newFilters.categoryId;
        } else {
          newFilters.equipmentType = valueId;
          newFilters.categoryId = valueId;
        }
      } else if (type === 'make') {
        if (newFilters.make === valueId || !valueId) {
          delete newFilters.make;
        } else {
          newFilters.make = valueId;
        }
      } else if (type === 'city') {
        if (newFilters.city === valueName || newFilters.city === valueId || !valueId) {
          delete newFilters.city;
          delete newFilters.governorateId;
        } else {
          newFilters.city = valueName || valueId;
          if (extraId) newFilters.governorateId = extraId;
        }
      } else if (type === 'price') {
        if (newFilters.priceId === valueId || !valueId) {
          delete newFilters.priceId;
          delete newFilters.priceMin;
          delete newFilters.priceMax;
        } else {
          newFilters.priceId = valueId;
          newFilters.priceMin = min !== undefined ? String(min) : undefined;
          newFilters.priceMax = max !== undefined ? String(max) : undefined;
        }
      } else if (type === 'condition') {
        if (newFilters.condition === valueId || !valueId) {
          delete newFilters.condition;
          delete newFilters.conditionId;
        } else {
          newFilters.condition = valueId;
          newFilters.conditionId = valueId;
        }
      }
      return newFilters;
    });
  }, []);

  const handleViewAllVisualFilters = useCallback(() => {
    setIsFilterVisible(true);
  }, []);

  const handleAddEquipment = useCallback(() => {
    navigateToEquipmentForm('push');
  }, []);

  const itemPressHandlersRef = useRef<Map<string, () => void>>(new Map());
  const getItemPressHandler = useCallback((id: string) => {
    let handler = itemPressHandlersRef.current.get(id);
    if (!handler) {
      handler = () => router.push(`/equipment/${id}`);
      itemPressHandlersRef.current.set(id, handler);
    }
    return handler;
  }, []);

  const keyExtractor = useCallback((item: UnifiedCardItem) => item.id, []);

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: UnifiedCardItem }) => (
      <View style={s.cardWrapper}>
        <ListingCard item={item} onPress={getItemPressHandler(item.id)} />
      </View>
    ),
    [getItemPressHandler]
  );

  const listHeaderComponent = useMemo(
    () => (
      <View style={s.listHeader}>
        <EquipmentVisualFilters
          selectedCategoryId={filters.equipmentType || filters.categoryId}
          selectedMake={filters.make}
          selectedCity={filters.city}
          selectedPriceId={filters.priceId}
          selectedConditionId={filters.condition || filters.conditionId}
          onSelectFilter={handleSelectVisualFilter}
          onViewAll={handleViewAllVisualFilters}
          glassSupport={glassSupport}
        />

        <BrowseResultsBar
          resultsCount={items.length}
          entityName="معدة"
          iconName="construct-outline"
          activeFiltersCount={activeFiltersCount}
          onClearAll={handleClearAll}
          glassSupport={glassSupport}
        />
      </View>
    ),
    [
      filters.equipmentType,
      filters.categoryId,
      filters.make,
      filters.city,
      filters.priceId,
      filters.condition,
      filters.conditionId,
      handleSelectVisualFilter,
      handleViewAllVisualFilters,
      glassSupport,
      items.length,
      activeFiltersCount,
      handleClearAll,
    ]
  );

  const listFooterComponent = useMemo(
    () => (
      <>
        {isFetchingNextPage && (
          <ActivityIndicator size="small" color={Colors.equipmentPrimary} style={s.nextPageLoader} />
        )}
        {isFetchNextPageError && (
          <PaginationErrorRow
            message="تعذر تحميل المزيد من المعدات"
            onRetry={fetchNextPage}
            testIDPrefix="equipment"
          />
        )}
        {items.length > 0 && (
          <SectionFooterAction
            title="لديك معدة ثقيلة للبيع أو للإيجار؟"
            subtitle="انشر إعلانك الآن ووصل لآلاف المقاولين والشركات"
            buttonText="أضف معدتك"
            iconName="construct-outline"
            iconImage={CATEGORY_ICONS.equipment}
            onPress={handleAddEquipment}
          />
        )}
      </>
    ),
    [isFetchingNextPage, isFetchNextPageError, fetchNextPage, items.length, handleAddEquipment]
  );

  const handleResetFilters = useCallback(() => {
    setFilters({});
  }, []);

  const handleResetSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const listEmptyComponent = useMemo(
    () => (
      <BrowseEmptyState
        isLoading={showSkeleton}
        isError={isError && items.length === 0}
        error={error}
        errorTitle="تعذر تحميل المعدات"
        errorTestID="equipment-browse-error-state"
        emptyTestID="equipment-browse-empty-state"
        activeFiltersCount={activeFiltersCount}
        hasActiveSearch={debouncedSearch.trim().length > 0}
        onRetry={() => refetch()}
        onClearAll={handleClearAll}
        onResetFilters={handleResetFilters}
        onResetSearch={handleResetSearch}
        iconName="construct-outline"
        iconColor={Colors.equipmentPrimary}
        emptyTitle="لا توجد معدات مطابقة"
        emptySubtitle="لم نعثر على أي معدات تتطابق مع معايير البحث الخاصة بك."
        emptyFilteredSubtitle="لم نعثر على أي نتائج تطابق خيارات التصفية أو البحث الحالية. جرب مسح بعض الفلاتر."
      />
    ),
    [
      showSkeleton,
      isError,
      error,
      items.length,
      activeFiltersCount,
      debouncedSearch,
      refetch,
      handleClearAll,
      handleResetFilters,
      handleResetSearch,
    ]
  );

  return (
    <View style={s.root}>
      {/* ── HEADER ── */}
      <BrowseHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="ابحث عن معدات..."
        activeFiltersCount={activeFiltersCount}
        onFilterPress={() => setIsFilterVisible(true)}
        glassSupport={glassSupport}
      />

      <CollapsibleSubHeader>
        <ListingTabs
          tabs={EQUIPMENT_BROWSE_TABS}
          activeTabId={filters.dealType || ''}
          onChangeTab={(id) => {
            if (id === OPERATORS_TAB) {
              router.push('/equipment/operators/browse');
            } else if (id === filters.dealType) {
               const newFilters = { ...filters };
               delete newFilters.dealType;
               setFilters(newFilters);
            } else {
               setFilters({ ...filters, dealType: id });
            }
          }}
          glassSupport={glassSupport}
        />
        <QuickFilters
          filters={quickFilterItems}
          onFilterPress={(id) => setActiveDropdown(id as EquipmentDropdownKind)}
          onClearFilter={handleClearQuickFilter}
        />
      </CollapsibleSubHeader>

      {isRefetchError && items.length > 0 && (
        <StaleDataBanner
          onRetry={() => refetch()}
          isRefetching={isFetching && !isFetchingNextPage}
        />
      )}

      {/* ── LISTINGS LIST ── */}
      <Animated.FlatList
        ref={listRef}
        {...BROWSE_LIST_VIRTUALIZATION_PROPS}
        data={items}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          s.listContent,
          {
            paddingTop: Spacing.space2,
            paddingBottom: UNIFIED_BOTTOM_BAR_HEIGHT + Math.max(insets.bottom, 12) + 8,
          },
        ]}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !showSkeleton && !isFetchingNextPage}
            onRefresh={() => {
              void refetch()
            }}
            tintColor={Colors.equipmentPrimary}
          />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={listHeaderComponent}
        ListFooterComponent={listFooterComponent}
        ListEmptyComponent={listEmptyComponent}
        renderItem={renderItem}
      />

      <QuickFilterModal
        visible={activeDropdown !== null}
        title={activeDropdownData?.title || ''}
        options={activeDropdownData?.options || []}
        selectedId={activeDropdownData?.selectedId}
        onSelect={(id) => {
          if (activeDropdown) {
            setFilters((prev) => applyEquipmentFilter(prev, activeDropdown, id));
          }
        }}
        onClose={() => setActiveDropdown(null)}
        accentColor={Colors.equipmentPrimary}
      />

      {/* Filter Bottom Sheet */}
      <EquipmentFilterBottomSheet
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        initialFilters={filters}
        onApplyFilters={handleApplyFilters}
      />

      <EquipmentBottomBar glassSupport={glassSupport} />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.slateSurface,
  },
  listHeader: {
    marginBottom: Spacing.space2,
  },
  listContent: {},
  nextPageLoader: {
    margin: Spacing.space5,
  },
  cardWrapper: {
    paddingHorizontal: Spacing.space4,
    marginBottom: LARGE_CARD_GAP,
  },
});
