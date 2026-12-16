import React, { memo, useMemo } from 'react'
import { useRouter } from 'expo-router'
import { getDealTypeOptions } from '../../../constants/options/dealType'
import { Colors } from '../../../constants/colors'
import { type GlassSupport } from '../../navigation/glassSupport'
import {
  GlassCategoriesGrid,
  GlassCategoryTabItem,
} from '../../ui/GlassCategoriesGrid'

const EQUIPMENT_DEAL_GRID_OPTIONS = getDealTypeOptions('equipment').filter(
  (opt) => opt.value !== 'WANTED'
)

const EQUIPMENT_DEAL_ICONS: Record<string, GlassCategoryTabItem['icon']> = {
  SALE: 'cube-outline',
  RENTAL: 'key',
}

export const EquipmentCategoriesGrid = memo(function EquipmentCategoriesGrid({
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
        onPress: () => router.push({ pathname: '/equipment/browse', params: { type: 'new' } }),
      },
      {
        id: 'used',
        label: 'مستعملة',
        icon: 'construct-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push({ pathname: '/equipment/browse', params: { type: 'used' } }),
      },
      ...EQUIPMENT_DEAL_GRID_OPTIONS.map((opt) => ({
        id: opt.value.toLowerCase(),
        label: opt.label,
        icon: EQUIPMENT_DEAL_ICONS[opt.value] ?? 'cube-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () =>
          router.push({ pathname: '/equipment/browse', params: { dealType: opt.value } }),
      })),
      {
        id: 'operators',
        label: 'المشغلين',
        icon: 'people',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/equipment/operators/browse'),
      },
    ],
    [router]
  )

  return <GlassCategoriesGrid items={tabs} support={support} />
})

