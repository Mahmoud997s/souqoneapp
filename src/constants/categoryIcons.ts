import type { ImageRequireSource } from 'react-native'

/** The sections whose page still ends on the old banner. */
export type CategoryVertical = 'services' | 'parts' | 'equipment' | 'buses' | 'operators'

export const CATEGORY_ICONS: Record<CategoryVertical, ImageRequireSource> = {
  services: require('../../assets/images/categories/cat-services.png'),
  parts: require('../../assets/images/categories/cat-parts.png'),
  equipment: require('../../assets/images/categories/cat-equipment.png'),
  buses: require('../../assets/images/categories/cat-buses.png'),
  operators: require('../../assets/images/categories/cat-operators.png'),
} as const
