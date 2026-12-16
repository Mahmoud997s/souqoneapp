import React, { useState, useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';

import { Colors } from '../../src/constants/colors';
import { Gradients } from '../../src/constants/gradients';
import { Spacing } from '../../src/constants/spacing';
import { useScrollAwareNav } from '../../src/hooks/useScrollAwareNav';
import { useGlassSupport } from '../../src/components/navigation/glassSupport';

// Feature Components
import { BusCategoriesGrid } from '../../src/components/buses/landing/BusCategoriesGrid';
import { BusHorizontalList } from '../../src/components/buses/landing/BusHorizontalList';
import { useBuses } from '../../src/hooks/useBuses';
import { BusesHowItWorks } from '../../src/components/buses/landing/BusesHowItWorks';
import { BusesBottomBar } from '../../src/components/buses/BusesBottomBar';
import { SectionFooterAction } from '../../src/components/ui/SectionFooterAction';
import { CATEGORY_ICONS } from '../../src/constants/categoryIcons';
import { navigateToBusForm } from '../../src/components/ui/DraftResumePrompt';
import { SectionHeader } from '../../src/components/navigation/SectionHeader';
import { headerContentTop } from '../../src/components/navigation/BrandHeader';
import { UNIFIED_BOTTOM_BAR_HEIGHT } from '../../src/components/navigation/UnifiedBottomBar';
import { scheduleIdleTask } from '../../src/utils/scheduleIdleTask';
import { FEATURES } from '../../src/constants/features';

export default function BusesLandingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollTo = useCallback((y: number) => scrollRef.current?.scrollTo({ y, animated: true }), []);
  const { scrollHandler, scrollY } = useScrollAwareNav({ settleHeaderTo: scrollTo });
  const glassSupport = useGlassSupport();

  const handleAddBus = useCallback(() => navigateToBusForm(), []);
  const handlePressBus = useCallback((item: { id: string }) => router.push({ pathname: '/buses/[id]', params: { id: item.id } }), [router]);
  const handleBrowseAll = useCallback(() => router.push('/buses/browse'), [router]);
  const handleSeeAllNewest = useCallback(() => router.push({ pathname: '/buses/browse', params: { sort: 'newest' } }), [router]);
  const handleSeeAllPremium = useCallback(() => router.push({ pathname: '/buses/browse', params: { isPremium: 'true' } }), [router]);
  const handleSeeAllSale = useCallback(() => router.push({ pathname: '/buses/browse', params: { dealType: 'SALE' } }), [router]);
  const handleSeeAllContract = useCallback(() => router.push({ pathname: '/buses/browse', params: { dealType: 'SALE', hasContract: 'true' } }), [router]);
  const handleSeeAllRent = useCallback(() => router.push({ pathname: '/buses/browse', params: { dealType: 'RENTAL' } }), [router]);
  const handleNotifications = useCallback(() => router.push('/profile/notifications'), [router]);
  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.push('/');
  }, [router]);

  const [loadRest, setLoadRest] = useState(false);
  React.useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const task = scheduleIdleTask(() => {
      timeout = setTimeout(() => setLoadRest(true), 150);
    });
    return () => {
      task.cancel();
      if (timeout) clearTimeout(timeout);
    };
  }, []);

  // Stable, cached queries at the screen root (Matching Cars architecture)
  const {
    data: newestBuses = [],
    isLoading: loadingNewest,
    isError: isNewestError,
    error: newestError,
    refetch: refetchNewest,
    isRefetchError: isNewestRefetchError,
    isRefetching: isNewestRefetching,
  } = useBuses(
    { sort: 'newest', limit: 8 },
    { enabled: loadRest }
  );
  const {
    data: saleBuses = [],
    isLoading: loadingSale,
    isError: isSaleError,
    error: saleError,
    refetch: refetchSale,
    isRefetchError: isSaleRefetchError,
    isRefetching: isSaleRefetching,
  } = useBuses(
    { dealType: 'SALE', limit: 8 },
    { enabled: loadRest }
  );
  const {
    data: contractBuses = [],
    isLoading: loadingContract,
    isError: isContractError,
    error: contractError,
    refetch: refetchContract,
    isRefetchError: isContractRefetchError,
    isRefetching: isContractRefetching,
  } = useBuses(
    { dealType: 'SALE', hasContract: true, limit: 8 },
    { enabled: loadRest }
  );
  const {
    data: rentBuses = [],
    isLoading: loadingRent,
    isError: isRentError,
    error: rentError,
    refetch: refetchRent,
    isRefetchError: isRentRefetchError,
    isRefetching: isRentRefetching,
  } = useBuses(
    { dealType: 'RENTAL', limit: 8 },
    { enabled: loadRest }
  );

  // Safe client-side derivation of premium buses (eliminates 400 Bad Request error)
  const premiumBuses = React.useMemo(() => {
    if (!FEATURES.PAYMENTS_ENABLED) return [];
    return newestBuses.filter((b: any) => b.isPremium || b.raw?.isPremium);
  }, [newestBuses]);

  return (
    <View style={s.root}>

      {/* ── STICKY HEADER ── */}
      <SectionHeader
        scrollY={scrollY}
        glassSupport={glassSupport}
        title="ســوق ون للحافلات"
        subtitle="حافلات للبيع وللإيجار ونقل الركاب"
        searchPlaceholder="عن أي حافلة تبحث؟"
        onSearchPress={handleBrowseAll}
        onBackPress={handleBack}
        onBellPress={handleNotifications}
      />

      {/* ── SCROLLABLE CONTENT ── */}
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: headerContentTop(insets.top),
          paddingBottom: UNIFIED_BOTTOM_BAR_HEIGHT + Math.max(insets.bottom, 12) + 8,
        }}
      >
        <View style={s.content}>
          <BusCategoriesGrid support={glassSupport} />

          {/* LISTS */}
          {loadRest && (
            <>
              <BusHorizontalList
                title="أحدث اعلانات الحافلات"
                subTitle="تصفح أحدث عروض وإعلانات الحافلات المضافة"
                data={newestBuses}
                isLoading={loadingNewest}
                isError={isNewestError && newestBuses.length === 0}
                error={newestError}
                onRetry={refetchNewest}
                isRefetchError={isNewestRefetchError}
                isRefetching={isNewestRefetching}
                emptyText="لا توجد حافلات مضافة حالياً"
                onSeeAll={handleSeeAllNewest}
                onPressItem={handlePressBus}
              />

              {FEATURES.PAYMENTS_ENABLED && premiumBuses.length > 0 && (
                <BusHorizontalList
                  title="حافلات مميزة"
                  subTitle="إعلانات موثوقة ومختارة بعناية"
                  data={premiumBuses}
                  isLoading={loadingNewest}
                  onRetry={refetchNewest}
                  isRefetchError={isNewestRefetchError}
                  isRefetching={isNewestRefetching}
                  emptyText="لا توجد حافلات مميزة حالياً"
                  onSeeAll={handleSeeAllPremium}
                  onPressItem={handlePressBus}
                />
              )}

              <BusHorizontalList
                title="حافلات للبيع"
                subTitle="تصفح أفضل عروض بيع الحافلات"
                data={saleBuses}
                isLoading={loadingSale}
                isError={isSaleError && saleBuses.length === 0}
                error={saleError}
                onRetry={refetchSale}
                isRefetchError={isSaleRefetchError}
                isRefetching={isSaleRefetching}
                emptyText="لا توجد حافلات للبيع حالياً"
                onSeeAll={handleSeeAllSale}
                onPressItem={handlePressBus}
              />

              <BusHorizontalList
                title="حافلات للبيع بعقد"
                subTitle="حافلات مع عقود تشغيل قائمة ومضمونة"
                data={contractBuses}
                isLoading={loadingContract}
                isError={isContractError && contractBuses.length === 0}
                error={contractError}
                onRetry={refetchContract}
                isRefetchError={isContractRefetchError}
                isRefetching={isContractRefetching}
                emptyText="لا توجد حافلات للبيع بعقد حالياً"
                onSeeAll={handleSeeAllContract}
                onPressItem={handlePressBus}
              />

              <BusHorizontalList
                title="حافلات للإيجار"
                subTitle="خيارات تأجير مرنة ومتنوعة"
                data={rentBuses}
                isLoading={loadingRent}
                isError={isRentError && rentBuses.length === 0}
                error={rentError}
                onRetry={refetchRent}
                isRefetchError={isRentRefetchError}
                isRefetching={isRentRefetching}
                emptyText="لا توجد حافلات للإيجار حالياً"
                onSeeAll={handleSeeAllRent}
                onPressItem={handlePressBus}
              />
            </>
          )}

          <BusesHowItWorks />

          {/* Unified Action Banner & Support Help */}
          <SectionFooterAction
            isLanding
            title="لديك حافلة للبيع أو للإيجار؟"
            subtitle="انشر إعلانك الآن ووصل لآلاف المشترين في منطقتك"
            buttonText="أضف إعلانك"
            iconName="bus-outline"
            iconImage={CATEGORY_ICONS.buses}
            onPress={handleAddBus}
          />
        </View>
      </Animated.ScrollView>

      <BusesBottomBar glassSupport={glassSupport} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.homeBg },
  content: {
    paddingHorizontal: Spacing.space5,
    gap: 20,
    paddingBottom: 0,
  },
});
