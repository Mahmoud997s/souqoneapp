import React, { memo, useMemo } from 'react'
import { useRouter } from 'expo-router'
import { getBusDealFilterOptions } from '../../../constants/options/dealType'
import { Colors } from '../../../constants/colors'
import { type GlassSupport } from '../../navigation/glassSupport'
import {
  GlassCategoriesGrid,
  GlassCategoryTabItem,
} from '../../ui/GlassCategoriesGrid'

const BUS_DEAL_GRID_OPTIONS = getBusDealFilterOptions().filter((opt) => opt.id !== 'SALE')

const BUS_DEAL_ICONS: Record<string, GlassCategoryTabItem['icon']> = {
  SALE_WITH_CONTRACT: 'document-text-outline',
  RENTAL: 'key',
}

export const BusCategoriesGrid = memo(function BusCategoriesGrid({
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
        onPress: () => router.push({ pathname: '/buses/browse', params: { condition: 'NEW' } }),
      },
      {
        id: 'used',
        label: 'مستعملة',
        icon: 'bus-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push({ pathname: '/buses/browse', params: { condition: 'USED' } }),
      },
      ...BUS_DEAL_GRID_OPTIONS.map((opt) => ({
        id: opt.id === 'SALE_WITH_CONTRACT' ? 'contract' : opt.id.toLowerCase(),
        label: opt.label,
        icon: BUS_DEAL_ICONS[opt.id] ?? 'bus-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () =>
          router.push({
            pathname: '/buses/browse',
            params: opt.hasContract
              ? { dealType: opt.dealType, hasContract: 'true' }
              : { dealType: opt.dealType },
          }),
      })),
    ],
    [router]
  )

  return <GlassCategoriesGrid items={tabs} support={support} />
})

