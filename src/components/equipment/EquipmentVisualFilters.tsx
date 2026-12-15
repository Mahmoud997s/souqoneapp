import React, { useMemo } from 'react';
import { View, Text, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { FilterGlassTokens } from '../../constants/filterGlassTokens';
import { getBrandLogo } from '../../constants/brandLogos';
import { type ResolvedTopCity } from '../../constants/topCities';
import { useTopCities } from '../../hooks/useTopCities';
import {
  VisualFiltersBase,
  VisualFilterTab,
  visualFiltersStyles,
} from '../ui/VisualFiltersBase';
import { type GlassSupport } from '../navigation/glassSupport';

// ─── 1. EQUIPMENT CATEGORIES DATA ───
export interface EquipmentCategoryItem {
  id: string;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

export const EQUIPMENT_CATEGORIES_DATA: EquipmentCategoryItem[] = [
  { id: 'EXCAVATOR', label: 'حفار', icon: 'excavator' },
  { id: 'LOADER', label: 'شيول / لودر', icon: 'tractor' },
  { id: 'BULLDOZER', label: 'بلدوزر / جرافة', icon: 'bulldozer' },
  { id: 'CRANE', label: 'رافعة / كرين', icon: 'crane' },
  { id: 'FORKLIFT', label: 'رافعة شوكية', icon: 'forklift' },
  { id: 'CONCRETE_MIXER', label: 'خلاطة خرسانة', icon: 'truck-delivery' },
  { id: 'GENERATOR', label: 'مولد كهرباء', icon: 'lightning-bolt' },
  { id: 'COMPRESSOR', label: 'كمبروسر / ضاغط', icon: 'gauge' },
  { id: 'SCAFFOLDING', label: 'سقالات وموقع', icon: 'ladder' },
  { id: 'WELDING_MACHINE', label: 'ماكينة لحام', icon: 'flash' },
  { id: 'TRUCK', label: 'شاحنة نقل', icon: 'truck' },
  { id: 'DUMP_TRUCK', label: 'شاحنة تفريغ (قلاب)', icon: 'dump-truck' },
  { id: 'WATER_TANKER', label: 'صهريج مياه', icon: 'water-pump' },
  { id: 'LIGHT_EQUIPMENT', label: 'معدات خفيفة', icon: 'tools' },
  { id: 'OTHER_EQUIPMENT', label: 'معدات أخرى', icon: 'cog' },
];

// ─── 2. POPULAR EQUIPMENT BRANDS IN OMAN & GCC ───
export const EQUIPMENT_POPULAR_MAKES = [
  { id: 'cat', name: 'كاتربيلر', en: 'CAT', logo: null, icon: 'excavator' },
  { id: 'komatsu', name: 'كوماتسو', en: 'Komatsu', logo: null, icon: 'bulldozer' },
  { id: 'jcb', name: 'جي سي بي', en: 'JCB', logo: null, icon: 'tractor' },
  { id: 'bobcat', name: 'بوبكات', en: 'Bobcat', logo: null, icon: 'forklift' },
  { id: 'volvo', name: 'فولفو', en: 'Volvo', logo: getBrandLogo('volvo'), icon: 'truck' },
  { id: 'hitachi', name: 'هيتاشي', en: 'Hitachi', logo: null, icon: 'crane' },
  { id: 'doosan', name: 'دوسان', en: 'Doosan', logo: null, icon: 'dump-truck' },
  { id: 'sany', name: 'ساني', en: 'SANY', logo: null, icon: 'crane' },
];

// ─── 4. PRICE RANGES (7 items -> 1 row) ───
const PRICE_RANGES = [
  { id: 'p1', label: 'أقل من 50 ر.ع', min: 0, max: 50 },
  { id: 'p2', label: '50 - 100 ر.ع', min: 50, max: 100 },
  { id: 'p3', label: '100 - 500 ر.ع', min: 100, max: 500 },
  { id: 'p4', label: '500 - 1,000 ر.ع', min: 500, max: 1000 },
  { id: 'p5', label: '1,000 - 5,000 ر.ع', min: 1000, max: 5000 },
  { id: 'p6', label: '5,000 - 10,000 ر.ع', min: 5000, max: 10000 },
  { id: 'p7', label: 'أكثر من 10,000 ر.ع', min: 10000, max: undefined },
];

// ─── 5. CONDITIONS (4 items -> 1 row) ───
export interface EquipmentConditionItem {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const CONDITIONS: EquipmentConditionItem[] = [
  { id: 'NEW', name: 'جديدة (أصفار)', icon: 'sparkles-outline' },
  { id: 'LIKE_NEW', name: 'شبه جديدة', icon: 'ribbon-outline' },
  { id: 'USED', name: 'مستعملة بحالة جيدة', icon: 'construct-outline' },
  { id: 'GOOD', name: 'تحتاج صيانة بسيطة', icon: 'build-outline' },
];

export interface EquipmentVisualFiltersProps {
  onSelectFilter: (
    type: 'category' | 'make' | 'city' | 'price' | 'condition',
    valueId: string,
    valueName?: string,
    min?: number,
    max?: number,
    extraId?: number
  ) => void;
  onViewAll?: (tabId: string) => void;
  selectedCategoryId?: string;
  selectedMake?: string;
  selectedCity?: string;
  selectedPriceId?: string;
  selectedConditionId?: string;
  glassSupport?: GlassSupport;
}

export function EquipmentVisualFilters({
  onSelectFilter,
  onViewAll,
  selectedCategoryId,
  selectedMake,
  selectedCity,
  selectedPriceId,
  selectedConditionId,
  glassSupport,
}: EquipmentVisualFiltersProps) {
  const topCities = useTopCities();
  const tabs = useMemo(
    () => [
      {
        id: 'categories',
        label: 'أقسام المعدات',
        icon: 'construct-outline' as const,
        items: EQUIPMENT_CATEGORIES_DATA,
        rows: 2 as const, // 15 items >= 10 -> 2 rows
        getItemProps: (item: EquipmentCategoryItem) => {
          const isSelected = selectedCategoryId?.toUpperCase() === item.id.toUpperCase();
          return {
            id: item.id,
            label: item.label,
            isSelected,
            icon: (
              <View
                style={[
                  visualFiltersStyles.iconBox,
                  { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg },
                ]}
              >
                <MaterialCommunityIcons
                  name={item.icon}
                  size={14}
                  color={isSelected ? Colors.white : Colors.primary}
                />
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('category', '', undefined);
              } else {
                onSelectFilter('category', item.id, item.label);
              }
            },
          };
        },
      },
      {
        id: 'makes' as const,
        label: 'أشهر الماركات',
        icon: 'ribbon-outline' as const,
        items: EQUIPMENT_POPULAR_MAKES,
        rows: 1 as const, // 8 items < 10 -> 1 row
        getItemProps: (item: typeof EQUIPMENT_POPULAR_MAKES[number]) => {
          const isSelected =
            selectedMake?.toLowerCase() === item.name.toLowerCase() ||
            selectedMake?.toLowerCase() === item.id.toLowerCase() ||
            selectedMake?.toLowerCase() === item.en.toLowerCase();
          const logoSource = item.logo;
          return {
            id: item.id,
            label: item.name,
            isSelected,
            icon: (
              <View style={visualFiltersStyles.logoBox}>
                {logoSource ? (
                  <Image source={logoSource} style={visualFiltersStyles.brandLogo} resizeMode="contain" />
                ) : (
                  <View
                    style={[
                      visualFiltersStyles.iconBox,
                      { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: 'Almarai_800ExtraBold',
                        fontSize: 9.5,
                        color: isSelected ? Colors.white : Colors.primary,
                        textAlign: 'center',
                      }}
                      numberOfLines={1}
                    >
                      {item.en}
                    </Text>
                  </View>
                )}
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('make', '', undefined);
              } else {
                onSelectFilter('make', item.id, item.name);
              }
            },
          };
        },
      },
      ...(topCities.length > 0
        ? [
            {
              id: 'cities' as const,
              label: 'أهم المدن',
              icon: 'location-outline' as const,
              items: topCities,
              rows: 1 as const, // 8 items < 10 -> 1 row
              getItemProps: (item: ResolvedTopCity) => {
                const isSelected = selectedCity === item.name || selectedCity === item.id;
                return {
                  id: item.id,
                  label: item.name,
                  isSelected,
                  icon: (
                    <View
                      style={[
                        visualFiltersStyles.iconBox,
                        { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg },
                      ]}
                    >
                      <Ionicons
                        name={isSelected ? 'location' : 'location-outline'}
                        size={14}
                        color={isSelected ? Colors.white : Colors.primary}
                      />
                    </View>
                  ),
                  onPress: () => {
                    if (isSelected) {
                      onSelectFilter('city', '', undefined);
                    } else {
                      onSelectFilter('city', item.id, item.name, undefined, undefined, item.extraId);
                    }
                  },
                };
              },
            },
          ]
        : []),
      {
        id: 'prices' as const,
        label: 'الأسعار',
        icon: 'wallet-outline' as const,
        items: PRICE_RANGES,
        rows: 1 as const, // 7 items < 10 -> 1 row
        getItemProps: (item: typeof PRICE_RANGES[number]) => {
          const isSelected = selectedPriceId === item.id;
          return {
            id: item.id,
            label: item.label,
            isSelected,
            icon: (
              <View
                style={[
                  visualFiltersStyles.iconBox,
                  { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg },
                ]}
              >
                <Ionicons
                  name="wallet-outline"
                  size={14}
                  color={isSelected ? Colors.white : Colors.primary}
                />
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('price', '', undefined);
              } else {
                onSelectFilter('price', item.id, item.label, item.min, item.max);
              }
            },
          };
        },
      },
      {
        id: 'conditions' as const,
        label: 'الحالة',
        icon: 'shield-checkmark-outline' as const,
        items: CONDITIONS,
        rows: 1 as const, // 4 items < 10 -> 1 row
        getItemProps: (item: EquipmentConditionItem) => {
          const isSelected = selectedConditionId === item.id;
          return {
            id: item.id,
            label: item.name,
            isSelected,
            icon: (
              <View
                style={[
                  visualFiltersStyles.iconBox,
                  { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={isSelected ? Colors.white : Colors.primary}
                />
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('condition', '', undefined);
              } else {
                onSelectFilter('condition', item.id, item.name);
              }
            },
          };
        },
      },
    ],
    [selectedCategoryId, selectedMake, selectedCity, selectedPriceId, selectedConditionId, topCities, onSelectFilter]
  );

  return (
    <VisualFiltersBase
      tabs={tabs}
      defaultTab="categories"
      onViewAll={onViewAll}
      glassSupport={glassSupport}
    />
  );
}
