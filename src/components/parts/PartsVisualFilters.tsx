import React, { useMemo } from 'react';
import { View, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getBrandLogo } from '../../constants/brandLogos';
import { Colors } from '../../constants/colors';
import { PART_CATEGORIES } from '../../constants/parts';
import type { CarBrand } from '../../api/cars';
import {
  VisualFiltersBase,
  visualFiltersStyles,
} from '../ui/VisualFiltersBase';
import { type GlassSupport } from '../navigation/glassSupport';

// ─── STATIC DATA ───
export interface PartCategoryItem {
  id: string;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  bg: string;
}

interface ResolvedPopularMake {
  id: string;
  name: string;
  label: string;
  slug: string;
}

const CATEGORIES_DATA: PartCategoryItem[] = PART_CATEGORIES.map((cat) => ({
  id: cat.id,
  label: cat.label,
  icon: (cat.icon ?? 'dots-horizontal') as keyof typeof MaterialCommunityIcons.glyphMap,
  color: Colors.primary,
  bg: Colors.paleMint,
}));

// Exact Brand.slug values from GET /api/v1/cars/brands; only chooses which brands to display.
const POPULAR_MAKE_SLUGS = [
  'toyota',
  'nissan',
  'lexus',
  'hyundai',
  'kia',
  'honda',
  'ford',
  'chevrolet',
  'mercedes-benz',
  'bmw',
  'mitsubishi',
  'isuzu',
] as const;

export interface PartsVisualFiltersProps {
  onSelectFilter: (
    type: 'category' | 'make',
    valueId: string,
    valueName?: string
  ) => void;
  onViewAll: (tabId: string) => void;
  selectedCategory?: string;
  selectedMake?: string;
  brands?: CarBrand[];
  glassSupport?: GlassSupport;
}

export function PartsVisualFilters({
  onSelectFilter,
  onViewAll,
  selectedCategory,
  selectedMake,
  brands,
  glassSupport,
}: PartsVisualFiltersProps) {

  const popularMakes = useMemo<ResolvedPopularMake[]>(() => {
    if (!brands || brands.length === 0) return [];
    const bySlug = new Map(
      brands
        .filter((b) => Boolean(b.slug && b.name))
        .map((b) => [b.slug.toLowerCase(), b])
    );
    const items: ResolvedPopularMake[] = [];
    for (const slug of POPULAR_MAKE_SLUGS) {
      const brand = bySlug.get(slug);
      if (!brand) continue;
      items.push({
        id: brand.id,
        name: brand.name,
        label: brand.nameAr || brand.name,
        slug: brand.slug,
      });
    }
    return items;
  }, [brands]);

  const tabs = useMemo(
    () => [
      {
        id: 'categories',
        label: 'الأقسام الرئيسية',
        icon: 'grid-outline' as const,
        items: CATEGORIES_DATA,
        getItemProps: (item: PartCategoryItem) => {
          const isSelected = selectedCategory?.toUpperCase() === item.id.toUpperCase();
          return {
            id: item.id,
            label: item.label,
            isSelected,
            icon: (
              <View
                style={[
                  visualFiltersStyles.iconBox,
                  { backgroundColor: isSelected ? Colors.primary : item.bg },
                ]}
              >
                <MaterialCommunityIcons
                  name={item.icon}
                  size={16}
                  color={isSelected ? Colors.white : item.color}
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
        id: 'makes',
        label: 'الماركات المتوافقة',
        icon: 'car-sport-outline' as const,
        items: popularMakes,
        getItemProps: (item: ResolvedPopularMake) => {
          const isSelected =
            selectedMake?.toLowerCase() === item.name.toLowerCase();
          const logoSource = getBrandLogo(item.slug || item.id);
          return {
            id: item.id,
            label: item.label,
            isSelected,
            icon: (
              <View style={visualFiltersStyles.logoBox}>
                {logoSource ? (
                  <Image source={logoSource} style={visualFiltersStyles.brandLogo} resizeMode="contain" />
                ) : (
                  <Ionicons name="car-outline" size={16} color={Colors.primary} />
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
    ],
    [selectedCategory, selectedMake, onSelectFilter, popularMakes]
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
