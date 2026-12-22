import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { FilterGlassTokens } from '../../constants/filterGlassTokens';
import { SERVICE_TYPES, PROVIDER_TYPES, type ServiceSpecialization, type ServiceTypeOption } from '../../constants/services';
import { type ResolvedTopCity } from '../../constants/topCities';
import { useTopCities } from '../../hooks/useTopCities';
import {
  VisualFiltersBase,
  VisualFilterTab,
  visualFiltersStyles,
} from '../ui/VisualFiltersBase';
import { type GlassSupport } from '../navigation/glassSupport';

// ─── STATIC DATA ───
export const FEATURED_SPECIALIZATIONS: { id: ServiceSpecialization; name: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'OIL_AND_FILTERS', name: 'تغيير زيت وفلاتر', icon: 'color-fill-outline' },
  { id: 'AC_REPAIR', name: 'إصلاح تكييف', icon: 'snow-outline' },
  { id: 'AUTO_ELECTRICAL', name: 'كهرباء سيارات', icon: 'flash-outline' },
  { id: 'GENERAL_MECHANICS', name: 'ميكانيكا عامة', icon: 'build-outline' },
  { id: 'FULL_COMPUTER_DIAGNOSTICS', name: 'فحص كمبيوتر شامل', icon: 'scan-outline' },
  { id: 'NANO_CERAMIC', name: 'نانو سيراميك', icon: 'sparkles-outline' },
  { id: 'WINDOW_TINTING', name: 'تظليل وعازل حراري', icon: 'shield-outline' },
  { id: 'DENT_AND_COLLISION_REPAIR', name: 'سمكرة وتعديل صدمات', icon: 'hammer-outline' },
  { id: 'OVEN_FACTORY_PAINT', name: 'رش فرن ودهان', icon: 'color-palette-outline' },
  { id: 'TUNING_AND_TURBO', name: 'برمجة وتيربو', icon: 'speedometer-outline' },
  { id: 'ANDROID_CARPLAY_SCREENS', name: 'شاشات وكاميرات', icon: 'hardware-chip-outline' },
  { id: 'HYDRAULIC_FLATBED', name: 'سطحة هيدروليك', icon: 'car-sport-outline' },
  { id: 'SMART_KEY_PROGRAMMING', name: 'برمجة مفاتيح', icon: 'key-outline' },
  { id: 'PPF_PROTECTION', name: 'حماية PPF', icon: 'shield-checkmark-outline' },
];

const ENHANCED_PROVIDER_TYPES: { id: string; name: string; icon: keyof typeof Ionicons.glyphMap; label: string }[] = PROVIDER_TYPES.map((p) => {
  let icon: keyof typeof Ionicons.glyphMap = 'business-outline';
  if (p.id === 'INDIVIDUAL') icon = 'person-outline';
  if (p.id === 'MOBILE') icon = 'car-outline';
  if (p.id === 'COMPANY') icon = 'ribbon-outline';
  return { ...p, icon, name: p.label };
});

export interface ServicesVisualFiltersProps {
  onSelectFilter: (
    type: 'serviceType' | 'specialization' | 'city' | 'providerType',
    valueId: string,
    valueName?: string,
    extraId?: number
  ) => void;
  onViewAll?: (tabId: string) => void;
  selectedServiceType?: string;
  selectedSpecialization?: string;
  selectedCity?: string;
  selectedProviderType?: string;
  glassSupport?: GlassSupport;
}

export function ServicesVisualFilters({
  onSelectFilter,
  onViewAll,
  selectedServiceType,
  selectedSpecialization,
  selectedCity,
  selectedProviderType,
  glassSupport,
}: ServicesVisualFiltersProps) {
  const topCities = useTopCities();
  const tabs = useMemo(
    () => [
      {
        id: 'types',
        label: 'أنواع الخدمات',
        icon: 'construct-outline' as const,
        items: SERVICE_TYPES,
        getItemProps: (item: ServiceTypeOption) => {
          const isSelected = selectedServiceType === item.id;
          return {
            id: item.id,
            label: item.label,
            isSelected,
            icon: (
              <View style={[visualFiltersStyles.iconBox, { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg }]}>
                <Ionicons name={(item.icon as keyof typeof Ionicons.glyphMap) || 'build-outline'} size={14} color={isSelected ? Colors.white : Colors.primary} />
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('serviceType', '', undefined);
              } else {
                onSelectFilter('serviceType', item.id, item.label);
              }
            },
          };
        },
      },
      {
        id: 'specializations',
        label: 'أشهر التخصصات',
        icon: 'sparkles-outline' as const,
        items: FEATURED_SPECIALIZATIONS,
        getItemProps: (item: typeof FEATURED_SPECIALIZATIONS[number]) => {
          const isSelected = selectedSpecialization === item.id;
          return {
            id: item.id,
            label: item.name,
            isSelected,
            icon: (
              <View style={[visualFiltersStyles.iconBox, { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg }]}>
                <Ionicons name={item.icon || 'sparkles-outline'} size={14} color={isSelected ? Colors.white : Colors.primary} />
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('specialization', '', undefined);
              } else {
                onSelectFilter('specialization', item.id, item.name);
              }
            },
          };
        },
      },
      ...(topCities.length > 0
        ? [
            {
              id: 'cities',
              label: 'أهم المدن',
              icon: 'location-outline' as const,
              items: topCities,
              getItemProps: (item: ResolvedTopCity) => {
                const isSelected = selectedCity === item.name;
                return {
                  id: item.id,
                  label: item.name,
                  isSelected,
                  icon: (
                    <View style={[visualFiltersStyles.iconBox, { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg }]}>
                      <Ionicons name={isSelected ? 'location' : 'location-outline'} size={14} color={isSelected ? Colors.white : Colors.primary} />
                    </View>
                  ),
                  onPress: () => {
                    if (isSelected) {
                      onSelectFilter('city', '', undefined);
                    } else {
                      onSelectFilter('city', item.id, item.name, item.extraId);
                    }
                  },
                };
              },
            },
          ]
        : []),
      {
        id: 'providers',
        label: 'نوع المزود',
        icon: 'business-outline' as const,
        items: ENHANCED_PROVIDER_TYPES,
        getItemProps: (item: typeof ENHANCED_PROVIDER_TYPES[number]) => {
          const isSelected = selectedProviderType === item.id;
          return {
            id: item.id,
            label: item.name || item.label,
            isSelected,
            icon: (
              <View style={[visualFiltersStyles.iconBox, { backgroundColor: isSelected ? Colors.primary : FilterGlassTokens.card.iconTileBg }]}>
                <Ionicons name={item.icon || 'business-outline'} size={14} color={isSelected ? Colors.white : Colors.primary} />
              </View>
            ),
            onPress: () => {
              if (isSelected) {
                onSelectFilter('providerType', '', undefined);
              } else {
                onSelectFilter('providerType', item.id, item.label);
              }
            },
          };
        },
      },
    ],
    [selectedServiceType, selectedSpecialization, selectedCity, selectedProviderType, topCities, onSelectFilter]
  );

  return (
    <VisualFiltersBase
      tabs={tabs}
      defaultTab="types"
      onViewAll={onViewAll}
      glassSupport={glassSupport}
    />
  );
}
