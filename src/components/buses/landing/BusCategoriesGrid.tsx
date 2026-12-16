import React, { memo, useMemo } from 'react'
import type { Href } from 'expo-router'
import { useRouter } from 'expo-router'
import { DEAL_TYPE_LABELS } from '../../../constants/options/dealType'
import { Colors } from '../../../constants/colors'
import { type GlassSupport } from '../../navigation/glassSupport'
import {
  GlassCategoriesGrid,
  GlassCategoryTabItem,
} from '../../ui/GlassCategoriesGrid'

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
        onPress: () => router.push('/buses/browse?condition=NEW' as Href),
      },
      {
        id: 'used',
        label: 'مستعملة',
        icon: 'bus-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/buses/browse?condition=USED' as Href),
      },
      {
        id: 'contract',
        label: 'بيع بعقد',
        icon: 'document-text-outline',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () =>
          router.push('/buses/browse?dealType=SALE&hasContract=true' as Href),
      },
      {
        id: 'rental',
        label: 'تأجير',
        icon: 'key',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () =>
          router.push('/buses/browse?dealType=RENTAL' as Href),
      },
      {
        id: 'wanted',
        label: DEAL_TYPE_LABELS.WANTED,
        icon: 'megaphone',
        iconBg: Colors.paleMint,
        iconColor: Colors.primary,
        onPress: () => router.push('/buses/browse?dealType=WANTED' as Href),
      },
    ],
    [router]
  )

  return <GlassCategoriesGrid items={tabs} support={support} />
})

