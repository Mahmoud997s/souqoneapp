import { getDealTypeOptions, type DealTypeSection } from '../../../../constants/options/dealType'
import type { Circle } from '../../model/section'

const ICONS: Record<string, Circle['icon']> = { SALE: 'tag', RENTAL: 'key-variant', WANTED: 'magnify' }

/** The kinds of ad a section has, as circles. */
export const dealCircles = (section: DealTypeSection): Circle[] =>
  getDealTypeOptions(section).map(({ value, label }) => ({ key: 'deal', value, label, icon: ICONS[value] }))
