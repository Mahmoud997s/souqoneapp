import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Animated from 'react-native-reanimated';

import { useInfiniteBuses, useBusManufacturers } from '../../src/hooks/useBuses';
import { useScrollAwareNav } from '../../src/hooks/useScrollAwareNav';
import { useDebounce } from '../../src/hooks/useDebounce';
import { BUS_DEAL_TYPES, BUS_TYPES, BUS_MAKES } from '../../src/constants/buses';
import { BUS_SALE_WITH_CONTRACT_LABEL } from '../../src/constants/options/dealType';

const BUS_BROWSE_TABS = [
  ...BUS_DEAL_TYPES.flatMap((t) =>
    t.id === 'SALE'
      ? [t, { id: 'SALE_WITH_CONTRACT', label: BUS_SALE_WITH_CONTRACT_LABEL }]
      : [t]
  ),
];
import { BROWSE_LIST_VIRTUALIZATION_PROPS } from '../../src/constants/listVirtualization';
import {
  buildBusesQueryParams,
  clearBusesFilter,
  mergeBusesRouteParams,
  BusBrowseFilters,
} from '../../src/utils/browse-filters/busesBrowseFilters';
import { logWarn } from '../../src/utils/safeLog';

// Components
import { BrowseHeader } from '../../src/components/ui/BrowseHeader';
import { ListingTabs } from '../../src/components/ui/ListingTabs';
import { CollapsibleSubHeader } from '../../src/components/ui/CollapsibleSubHeader';
import { QuickFilters, QuickFilterItem } from '../../src/components/ui/QuickFilters';
import { BusCard } from '../../src/components/buses/BusCard';
import { BusesVisualFilters } from '../../src/components/buses/BusesVisualFilters';
import { BusFilterBottomSheet, BusFilters } from '../../src/components/filters/BusFilterBottomSheet';
import { QuickFilterModal } from '../../src/components/filters/QuickFilterModal';
import { useFilterLocations } from '../../src/hooks/useFilterLocations';
import {
  buildQuickFilterDropdownData,
  applyQuickFilterDropdownSelection,
} from '../../src/utils/browse-filters/quickFilterDropdown';
import { BrowseResultsBar } from '../../src/components/ui/BrowseResultsBar';
import { BrowseEmptyState } from '../../src/components/ui/BrowseEmptyState';
import { StaleDataBanner } from '../../src/components/listing-detail/StaleDataBanner';
import { SectionFooterAction } from '../../src/components/ui/SectionFooterAction';
import { CATEGORY_ICONS } from '../../src/constants/categoryIcons';
import { navigateToBusForm } from '../../src/components/ui/DraftResumePrompt';

import { Colors } from '../../src/constants/colors';
import { Spacing } from '../../src/constants/spacing';
import { BusesBottomBar } from '../../src/components/buses/BusesBottomBar';
import { UNIFIED_BOTTOM_BAR_HEIGHT } from '../../src/components/navigation/UnifiedBottomBar';
import { useGlassSupport } from '../../src/components/navigation/glassSupport';
import { UnifiedCardItem } from '../../src/types/unified-card.types';

const DROPDOWN_FILTERS = [
  { id: 'governorate', label: 'المدينة', icon: 'location-outline' },
  { id: 'make', label: 'الماركة', icon: 'bus-outline' },
  { id: 'capacity', label: 'السعة', icon: 'people-outline' },
  { id: 'busType', label: 'الفئة', icon: 'list-outline' },
  { id: 'sort', label: 'الترتيب', icon: 'swap-vertical-outline' },
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'الأحدث أولاً' },
  { id: 'popular', label: 'الأكثر شيوعاً' },
  { id: 'price_asc', label: 'السعر: الأقل للأعلى' },
  { id: 'price_desc', label: 'السعر: الأعلى للأقل' },
];

export default function BusesBrowseScreen() {
  const insets = useSafeAreaInsets();
  const glassSupport = useGlassSupport();
  const { scrollHandler } = useScrollAwareNav();
  const listRef = useRef<FlatList<UnifiedCardItem>>(null);
  const searchParams = useLocalSearchParams<{
    type?: string;
    featured?: string;
    dealType?: string;
    hasContract?: string;
    condition?: string;
    isPremium?: string;
  }>();

  const { governorates } = useFilterLocations();

  const { data: manufacturers } = useBusManufacturers();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 500);

  const [filters, setFilters] = useState<BusBrowseFilters>(() => {
    const initialFilters: BusBrowseFilters = {};
    if (searchParams.dealType) {
      initialFilters.dealType = searchParams.dealType.toUpperCase();
    } else if (searchParams.type) {
      const t = searchParams.type.toUpperCase();
      if (t === 'RENT' || t === 'RENTAL') initialFilters.dealType = 'RENTAL';
      else if (t === 'SALE') initialFilters.dealType = 'SALE';
      else if (t === 'CONTRACT') {
        initialFilters.dealType = 'SALE';
        initialFilters.hasContract = true;
      } else initialFilters.dealType = t;
    }
    if (searchParams.hasContract === 'true') {
      initialFilters.hasContract = true;
    }
    if (searchParams.condition) {
      initialFilters.condition = searchParams.condition;
    }
    if (searchParams.featured === 'true' || searchParams.isPremium === 'true') {
      initialFilters.isPremium = true;
    }
    return initialFilters;
  });

  // G-07: Merge incoming route params into existing filter state without wiping selections
  useEffect(() => {
    setFilters((prev) => mergeBusesRouteParams(prev, searchParams as Record<string, string | undefined>));
  }, [searchParams.dealType, searchParams.hasContract, searchParams.type, searchParams.condition, searchParams.featured, searchParams.isPremium]);

  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  // Combine query filters for API using pure module
  const queryFilters = useMemo(() => {
    return buildBusesQueryParams(filters, debouncedSearch);
  }, [debouncedSearch, filters]);

  // G-06: Scroll to top on filter / query change
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [queryFilters]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    isRefetchError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteBuses(queryFilters as any);

  const listings = useMemo(() => {
    return data?.pages.flatMap((page) => page.data) ?? [];
  }, [data]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.dealType) count++;
    if (filters.hasContract) count++;
    if (filters.condition) count++;
    if (filters.governorateId) count++;
    if (filters.make) count++;
    if (filters.busType) count++;
    if (filters.minCapacity || filters.capacityMin) count++;
    if (filters.minPrice || filters.maxPrice || filters.priceMin || filters.priceMax) count++;
    if (filters.yearMin || filters.yearMax) count++;
    if (filters.transmission) count++;
    if (filters.fuelType) count++;
    return count;
  }, [filters]);

  const handleClearAll = useCallback(() => setFilters((prev) => ({ sort: prev.sort })), []);

  const quickFilterItems: QuickFilterItem[] = DROPDOWN_FILTERS.map((qf) => {
    let isActive = false;
    let displayLabel = qf.label;

    if (qf.id === 'governorate') {
      isActive = !!filters.governorateId;
      if (isActive)
        displayLabel =
          governorates.find((g) => g.id === filters.governorateId)?.nameAr || 'المدينة';
    } else if (qf.id === 'make') {
      isActive = !!filters.make;
      if (isActive) {
        const found = manufacturers?.find((m) => m.name === filters.make || m.id === filters.make);
        displayLabel = found ? (found.nameAr || found.name) : (filters.make as string);
      }
    } else if (qf.id === 'capacity') {
      const cap = filters.minCapacity ?? filters.capacityMin;
      isActive = !!cap;
      if (isActive) displayLabel = `+ ${cap} مقعد`;
    } else if (qf.id === 'busType') {
      isActive = !!filters.busType;
      if (isActive)
        displayLabel =
          BUS_TYPES.find((b) => b.id === filters.busType)?.label || (filters.busType as string);
    } else if (qf.id === 'sort') {
      isActive = !!filters.sort && filters.sort !== 'newest';
      if (isActive) {
        displayLabel = SORT_OPTIONS.find((s) => s.id === filters.sort)?.label || qf.label;
      }
    }

    return {
      id: qf.id,
      label: displayLabel,
      icon: qf.icon as any,
      isActive,
    };
  });

  const handleClearQuickFilter = useCallback((id: string) => {
    setFilters((prev) => clearBusesFilter(prev, id));
  }, []);

  const handleSelectFilter = useCallback((
    type: 'make' | 'busType' | 'capacity' | 'city' | 'price',
    valueId: string,
    valueName?: string,
    min?: number,
    max?: number,
    extraId?: number
  ) => {
    if (type === 'make') {
      if (!valueId || valueId === filters.make) {
        setFilters((prev) => {
          const next = { ...prev };
          delete next.make;
          return next;
        });
        return;
      }
      setFilters((prev) => ({ ...prev, make: valueId }));
    } else if (type === 'busType') {
      if (!valueId || valueId === filters.busType) {
        setFilters((prev) => {
          const next = { ...prev };
          delete next.busType;
          return next;
        });
        return;
      }
      setFilters((prev) => ({ ...prev, busType: valueId as any }));
    } else if (type === 'capacity') {
      const currentCap = filters.minCapacity ?? filters.capacityMin;
      if (!valueId || min === currentCap) {
        setFilters((prev) => {
          const next = { ...prev };
          delete next.capacityMin;
          delete next.minCapacity;
          return next;
        });
        return;
      }
      setFilters((prev) => ({ ...prev, minCapacity: min, capacityMin: min }));
    } else if (type === 'city') {
      if (!valueId || valueId === String(filters.governorateId)) {
        setFilters((prev) => {
          const next = { ...prev };
          delete next.governorateId;
          delete next.city;
          return next;
        });
        return;
      }
      setFilters((prev) => ({
        ...prev,
        governorateId: extraId || Number(valueId), // governorateId: item.id
        city: valueName,
      }));
    } else if (type === 'price') {
      if (!valueId || valueId === filters.priceId) {
        setFilters((prev) => {
          const next = { ...prev };
          delete next.priceMin;
          delete next.priceMax;
          delete next.minPrice;
          delete next.maxPrice;
          delete next.priceId;
          return next;
        });
        return;
      }
      setFilters((prev) => ({
        ...prev,
        minPrice: min !== undefined ? String(min) : undefined,
        maxPrice: max !== undefined ? String(max) : undefined,
        priceMin: min !== undefined ? String(min) : undefined,
        priceMax: max !== undefined ? String(max) : undefined,
        priceId: valueId,
      }));
    }
  }, [filters.make, filters.busType, filters.minCapacity, filters.capacityMin, filters.governorateId, filters.priceId]);

  const handleViewAllVisualFilters = useCallback(() => {
    setIsFilterVisible(true);
  }, []);

  const handleAddBus = useCallback(() => {
    navigateToBusForm();
  }, []);

  const itemPressHandlersRef = useRef<Map<string, () => void>>(new Map());
  const getItemPressHandler = useCallback((id: string) => {
    let handler = itemPressHandlersRef.current.get(id);
    if (!handler) {
      handler = () => router.push(`/buses/${id}`);
      itemPressHandlersRef.current.set(id, handler);
    }
    return handler;
  }, []);

  const keyExtractor = useCallback((item: { id: string }) => item.id, []);

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: (typeof listings)[number] }) => (
      <View style={s.cardWrapper}>
        <BusCard
          item={item}
          onPress={getItemPressHandler(item.id)}
          fullWidth
        />
      </View>
    ),
    [getItemPressHandler]
  );

  const listHeaderComponent = useMemo(
    () => (
      <View style={s.listHeader}>
        <BusesVisualFilters
          selectedBrandId={filters.make}
          selectedCity={filters.city}
          selectedTypeId={filters.busType}
          selectedCapacity={filters.minCapacity ?? filters.capacityMin}
          selectedPriceId={filters.priceId}
          onSelectFilter={handleSelectFilter}
          onViewAll={handleViewAllVisualFilters}
          glassSupport={glassSupport}
        />

        {listings && listings.length > 0 && (
          <BrowseResultsBar
            resultsCount={listings.length}
            entityName="حافلة"
            iconName="bus-outline"
            activeFiltersCount={activeFiltersCount}
            onClearAll={handleClearAll}
            glassSupport={glassSupport}
          />
        )}
      </View>
    ),
    [
      filters.make,
      filters.city,
      filters.busType,
      filters.minCapacity,
      filters.capacityMin,
      filters.priceId,
      handleSelectFilter,
      handleViewAllVisualFilters,
      glassSupport,
      listings,
      activeFiltersCount,
      handleClearAll,
    ]
  );

  const listFooterComponent = useMemo(
    () => (
      <>
        {isFetchingNextPage && (
          <ActivityIndicator size="small" color={Colors.primary} style={s.loader} />
        )}
        {listings && listings.length > 0 && (
          <SectionFooterAction
            title="لديك حافلة للبيع؟"
            subtitle="انشر إعلانك الآن ووصل لآلاف المشترين"
            buttonText="أضف إعلانك"
            iconName="bus-outline"
            iconImage={CATEGORY_ICONS.buses}
            onPress={handleAddBus}
          />
        )}
      </>
    ),
    [isFetchingNextPage, listings, handleAddBus]
  );

  const activeDropdownData = useMemo(
    () =>
      buildQuickFilterDropdownData({
        activeDropdown,
        filters,
        vertical: 'buses',
        brands: manufacturers || [],
        governorates,
      }),
    [activeDropdown, filters, manufacturers, governorates],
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
        isLoading={isLoading}
        isError={isError && listings.length === 0}
        error={error}
        errorTitle="تعذر تحميل الحافلات"
        errorTestID="buses-browse-error-state"
        emptyTestID="buses-browse-empty-state"
        activeFiltersCount={activeFiltersCount}
        hasActiveSearch={debouncedSearch.trim().length > 0}
        onRetry={() => refetch()}
        onClearAll={handleClearAll}
        onResetFilters={handleResetFilters}
        onResetSearch={handleResetSearch}
        iconName="bus-outline"
        emptyTitle="لا توجد حافلات مطابقة"
        emptySubtitle="جرب تغيير الفلاتر أو كلمة البحث للعثور على نتائج أخرى"
        errorText="حدث خطأ أثناء تحميل الحافلات"
      />
    ),
    [
      isLoading,
      isError,
      error,
      listings.length,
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
        searchPlaceholder="ابحث في الحافلات..."
        activeFiltersCount={activeFiltersCount}
        onFilterPress={() => setIsFilterVisible(true)}
        glassSupport={glassSupport}
      />

      <CollapsibleSubHeader>
        <ListingTabs
          tabs={BUS_BROWSE_TABS}
          activeTabId={filters.dealType === 'SALE' && filters.hasContract ? 'SALE_WITH_CONTRACT' : filters.dealType || ''}
          onChangeTab={(id) => {
            const currentTab = filters.dealType === 'SALE' && filters.hasContract ? 'SALE_WITH_CONTRACT' : filters.dealType;
            if (id === currentTab) {
              const newFilters = { ...filters };
              delete newFilters.dealType;
              delete newFilters.hasContract;
              setFilters(newFilters);
            } else if (id === 'SALE_WITH_CONTRACT') {
              setFilters({ ...filters, dealType: 'SALE', hasContract: true });
            } else {
              const newFilters = { ...filters, dealType: id };
              delete newFilters.hasContract;
              setFilters(newFilters);
            }
          }}
          onClearTab={() => {
            const newFilters = { ...filters };
            delete newFilters.dealType;
            delete newFilters.hasContract;
            setFilters(newFilters);
          }}
          glassSupport={glassSupport}
        />
        <QuickFilters
          filters={quickFilterItems}
          onFilterPress={(id) => setActiveDropdown(id as string)}
          onClearFilter={handleClearQuickFilter}
        />
      </CollapsibleSubHeader>

      {isRefetchError && listings.length > 0 && (
        <StaleDataBanner
          onRetry={() => refetch()}
          isRefetching={isFetching && !isFetchingNextPage}
        />
      )}

      {/* ── LISTINGS LIST ── */}
      <Animated.FlatList
        ref={listRef}
        key="list-1-column"
        {...BROWSE_LIST_VIRTUALIZATION_PROPS}
        data={listings}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          s.listContent,
          {
            paddingTop: Spacing.space2,
            paddingBottom: UNIFIED_BOTTOM_BAR_HEIGHT + Math.max(insets.bottom, 12) + 8,
          },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && listings.length > 0}
            onRefresh={refetch}
            colors={[Colors.primary]}
          />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={listFooterComponent}
        ListHeaderComponent={listHeaderComponent}
        ListEmptyComponent={listEmptyComponent}
        renderItem={renderItem}
      />

      <BusFilterBottomSheet
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        currentFilters={filters}
        onApply={(appliedFilters) => setFilters(appliedFilters)}
      />

      <QuickFilterModal
        visible={!!activeDropdown && !!activeDropdownData}
        title={activeDropdownData?.title ?? ''}
        options={activeDropdownData?.options ?? []}
        selectedId={activeDropdownData?.selectedId}
        onSelect={(optionId) => {
          if (!activeDropdown) return;
          setFilters((prev) =>
            applyQuickFilterDropdownSelection({
              activeDropdown,
              optionId,
              filters: prev,
              vertical: 'buses',
              brands: manufacturers || [],
              governorates,
            }),
          );
        }}
        onClose={() => setActiveDropdown(null)}
      />

      <BusesBottomBar glassSupport={glassSupport} />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.neutralSurface,
  },
  listContent: {
    paddingBottom: Spacing.space6,
  },
  listHeader: {
    marginBottom: Spacing.space2,
  },
  cardWrapper: {
    paddingHorizontal: Spacing.space4,
    marginBottom: Spacing.space4,
  },
  loader: {
    margin: 20,
  },
});
