import React, { memo, useMemo } from 'react'
import type { Href } from 'expo-router'
import { useRouter } from 'expo-router'
import { DEAL_TYPE_LABELS } from '../../constants/options/dealType'
import { Colors } from '../../constants/colors'
import { type GlassSupport } from '../navigation/glassSupport'
import {
  GlassCategoriesGrid,
  GlassCategoryTabItem,
} from '../ui/GlassCategoriesGrid'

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
        onPress: () => router.push('/cars/browse?type=new' as Href),
      },
      {
        id: 'used',
        label: 'مستعملة',
        icon: 'car-sport',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/cars/browse?type=used' as Href),
      },
      {
        id: 'rental',
        label: 'تأجير',
        icon: 'key',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/cars/browse?dealType=RENTAL' as Href),
      },
      {
        id: 'wanted',
        label: DEAL_TYPE_LABELS.WANTED,
        icon: 'megaphone',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/cars/browse?dealType=WANTED' as Href),
      },
    ],
    [router]
  )

  return <GlassCategoriesGrid items={tabs} support={support} />
})

