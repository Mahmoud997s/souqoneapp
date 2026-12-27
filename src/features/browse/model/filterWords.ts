import { countAr, type CountWords } from '../../../utils/countAr'
import { BROWSE_TEXTS } from '../browseTexts'
import { isChosen, isRental, isWanted, OWNER_OF } from './filterRules'
import { isManyKey, isPlaceKey, isRangeKey, isSwitchKey, isTextKey, type FilterKey, type Filters, type ListKey, type ManyKey } from './filters'
import { rangeLabel } from './ranges'
import type { BrowseSection, OptionList, OptionLists } from './section'
import { COUNT_WORDS } from '../../../utils/countWords'

const NAMES: Record<Exclude<FilterKey, 'price'>, string> = {
  deal: 'نوع الإعلان',
  original: 'نوع القطعة',
  partCategory: 'القسم',
  provider: 'نوع المزود',
  role: 'الدور',
  serviceType: 'نوع الخدمة',
  specialties: 'التخصص',
  brand: 'الماركة',
  model: 'الموديل',
  trim: 'الفئة',
  bodyType: 'الهيكل',
  busType: 'الفئة',
  equipmentType: 'نوع المعدة',
  condition: 'الحالة',
  transmission: 'ناقل الحركة',
  fuel: 'الوقود',
  drive: 'نظام الدفع',
  nearMe: 'الأقرب لي',
  governorate: 'المحافظة',
  wilaya: 'الولاية',
  rate: 'الأجر اليومي',
  experience: 'سنوات الخبرة',
  year: 'سنة الصنع',
  mileage: 'الممشى (كم)',
  hours: 'ساعات العمل',
  capacity: 'السعة',
  warranty: 'الضمان',
  vehicleType: 'نوع المركبة',
  partNumber: 'رقم القطعة (OEM)',
  premium: 'مميز',
  openNow: 'فاتح الحين',
  comesToYou: 'خدمة متنقلة',
  availableNow: 'متاح الحين',
  negotiable: 'أجر قابل للتفاوض',
}
/** What the quick bar and the chips say, where the whole name has no room. */
const SHORT_NAMES: Partial<typeof NAMES> = { rate: 'الأجر', experience: 'الخبرة', negotiable: 'قابل للتفاوض' }
/** Of each filter with many answers, how several of them are said. */
const COUNTS: Record<ManyKey, CountWords> = { specialties: COUNT_WORDS.specialty }

/** What a filter is called. The price of a rental, and of what someone looks for, have names of their own. */
export function filterName(key: FilterKey, filters: Filters): string {
  if (key !== 'price') return NAMES[key]
  if (isWanted(filters)) return 'الميزانية'
  return isRental(filters) ? 'سعر الإيجار' : 'السعر'
}

export const shortName = (key: FilterKey, filters: Filters): string =>
  (key === 'price' ? undefined : SHORT_NAMES[key]) ?? filterName(key, filters)

/** Why a filter cannot be chosen yet, "اختار الماركة أول", or nothing when it can. */
export function waitsFor(key: FilterKey, filters: Filters): string | null {
  if (key === 'governorate' && filters.nearMe) return BROWSE_TEXTS.nearMe.inPlace
  const owner = OWNER_OF[key]
  return owner && filters[owner] === undefined ? BROWSE_TEXTS.pickFirst(NAMES[owner]) : null
}

const NOTHING: OptionList = { options: [] }

/** What a filter can be set to: a list of the section, or the circles' own choices. */
export function listOf({ circles }: BrowseSection, lists: OptionLists, key: ListKey): OptionList {
  const own = lists[key]
  if (own) return own
  const options = circles.options.filter((circle) => circle.key === key)
  return options.length > 0 ? { options } : NOTHING
}

/** What a filter is set to, as the page says it. A choice whose list has not come yet is said as the server writes it. */
export function valueLabel(section: BrowseSection, lists: OptionLists, filters: Filters, key: FilterKey): string {
  if (isRangeKey(key)) return rangeLabel(filters[key] ?? [null, null], key)
  if (isPlaceKey(key)) return filters[key]?.name ?? ''
  if (isSwitchKey(key)) return shortName(key, filters)
  if (key === 'nearMe') return BROWSE_TEXTS.nearMe.chip(NAMES[key])
  if (isTextKey(key)) return filters[key] ? BROWSE_TEXTS.number(filters[key].trim()) : ''
  if (filters[key] === undefined) return ''
  const chosen = isManyKey(key) ? (filters[key] ?? []) : [filters[key]]
  if (isManyKey(key) && chosen.length > 1) return countAr(chosen.length, COUNTS[key])
  return listOf(section, lists, key).options.find(({ value }) => isChosen(filters, key, value))?.label ?? chosen[0]
}
