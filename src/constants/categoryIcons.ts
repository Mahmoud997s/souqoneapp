import type { ImageRequireSource } from 'react-native'

/** The sections whose page still ends on the old banner. */
export type CategoryVertical = 'operators'

export const CATEGORY_ICONS: Record<CategoryVertical, ImageRequireSource> = {
  operators: require('../../assets/images/categories/cat-operators.png'),
} as const
