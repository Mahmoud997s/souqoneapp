import type { ImageRequireSource } from 'react-native'

export type CategoryVertical = 'cars' | 'services' | 'parts' | 'equipment' | 'buses' | 'operators'

export const CATEGORY_ICONS: Record<CategoryVertical, ImageRequireSource> = {
  cars: require('../../assets/images/categories/cat-cars.png'),
  services: require('../../assets/images/categories/cat-services.png'),
  parts: require('../../assets/images/categories/cat-parts.png'),
  equipment: require('../../assets/images/categories/cat-equipment.png'),
  buses: require('../../assets/images/categories/cat-buses.png'),
  operators: require('../../assets/images/categories/cat-operators.png'),
} as const
