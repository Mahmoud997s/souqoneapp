/** The app's sections, as every tab, filter, tile and heading names them. */
export const SECTION_NAMES = {
  cars: 'سيارات',
  services: 'خدمات',
  parts: 'قطع غيار',
  equipment: 'معدات',
  buses: 'باصات',
  operators: 'المشغلين',
} as const

export type SectionId = keyof typeof SECTION_NAMES

/** Operators as they are counted: one, two, three to ten, and more. */
export const COUNTED_OPERATORS = ['مشغّل واحد', 'مشغّلين', 'مشغّلين', 'مشغّلًا'] as const
