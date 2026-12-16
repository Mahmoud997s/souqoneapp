import React, { memo, useMemo } from 'react'
import { useRouter } from 'expo-router'
import { DEAL_TYPE_LABELS } from '../../../constants/options/dealType'
import { Colors } from '../../../constants/colors'
import { type GlassSupport } from '../../navigation/glassSupport'
import {
  GlassCategoriesGrid,
  GlassCategoryTabItem,
} from '../../ui/GlassCategoriesGrid'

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
        onPress: () => router.push('/equipment/browse?type=new'),
      },
      {
        id: 'used',
        label: 'مستعملة',
        icon: 'construct-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/equipment/browse?type=used'),
      },
      {
        id: 'sale',
        label: DEAL_TYPE_LABELS.SALE,
        icon: 'cube-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/equipment/browse?dealType=SALE'),
      },
      {
        id: 'rental',
        label: DEAL_TYPE_LABELS.RENTAL,
        icon: 'key',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/equipment/browse?dealType=RENTAL'),
      },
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

