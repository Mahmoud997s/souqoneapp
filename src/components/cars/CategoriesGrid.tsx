import React, { memo, useMemo } from 'react'
import { useRouter } from 'expo-router'
import { getDealTypeOptions } from '../../constants/options/dealType'
import { Colors } from '../../constants/colors'
import { type GlassSupport } from '../navigation/glassSupport'
import {
  GlassCategoriesGrid,
  GlassCategoryTabItem,
} from '../ui/GlassCategoriesGrid'

const CAR_DEAL_GRID_OPTIONS = getDealTypeOptions('cars').filter((opt) => opt.value !== 'SALE')

const CAR_DEAL_ICONS: Record<string, GlassCategoryTabItem['icon']> = {
  RENTAL: 'key',
  WANTED: 'megaphone',
}

export const CategoriesGrid = memo(function CategoriesGrid({
  support,
}: {
  support?: GlassSupport
} = {}) {
  const router = useRouter()

  const tabs: GlassCategoryTabItem[] = useMemo(
    () => [
      {
        id: 'new',
        label: 'جديدة',
        icon: 'sparkles',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push({ pathname: '/cars/browse', params: { type: 'new' } }),
      },
      {
        id: 'used',
        label: 'مستعملة',
        icon: 'car-sport',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push({ pathname: '/cars/browse', params: { type: 'used' } }),
      },
      ...CAR_DEAL_GRID_OPTIONS.map((opt) => ({
        id: opt.value.toLowerCase(),
        label: opt.label,
        icon: CAR_DEAL_ICONS[opt.value] ?? 'pricetag-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push({ pathname: '/cars/browse', params: { dealType: opt.value } }),
      })),
    ],
    [router]
  )

  return <GlassCategoriesGrid items={tabs} support={support} />
})

