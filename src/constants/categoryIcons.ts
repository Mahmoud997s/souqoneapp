import type { ImageRequireSource } from 'react-native'

/** The sections whose page still ends on the old banner. */
export type CategoryVertical = 'services' | 'operators'

export const CATEGORY_ICONS: Record<CategoryVertical, ImageRequireSource> = {
  services: require('../../assets/images/categories/cat-services.png'),
  operators: require('../../assets/images/categories/cat-operators.png'),
} as const
