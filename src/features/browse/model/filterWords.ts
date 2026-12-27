import { BROWSE_TEXTS } from '../browseTexts'
import { isRental, isSameValue, isWanted, OWNER_OF } from './filterRules'
import { isPlaceKey, isRangeKey, isSwitchKey, isTextKey, type ChoiceKey, type FilterKey, type Filters } from './filters'
import { rangeLabel } from './ranges'
import type { BrowseSection, OptionList, OptionLists } from './section'

const NAMES: Record<Exclude<FilterKey, 'price'>, string> = {
  deal: 'نوع الإعلان',
  original: 'نوع القطعة',
  partCategory: 'القسم',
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
  governorate: 'المحافظة',
  wilaya: 'الولاية',
  year: 'سنة الصنع',
  mileage: 'الممشى (كم)',
  hours: 'ساعات العمل',
  capacity: 'السعة',
  warranty: 'الضمان',
  vehicleType: 'نوع المركبة',
  partNumber: 'رقم القطعة (OEM)',
  premium: 'مميز',
}

/** What a filter is called. The price of a rental, and of what someone looks for, have names of their own. */
export function filterName(key: FilterKey, filters: Filters): string {
  if (key !== 'price') return NAMES[key]
  if (isWanted(filters)) return 'الميزانية'
  return isRental(filters) ? 'سعر الإيجار' : 'السعر'
}

/** "اختار الماركة أول" while a filter waits for the one it belongs to, or nothing. */
export function waitsFor(key: FilterKey, filters: Filters): string | null {
  const owner = OWNER_OF[key]
  return owner && filters[owner] === undefined ? BROWSE_TEXTS.pickFirst(NAMES[owner]) : null
}

const NOTHING: OptionList = { options: [] }

/** What a filter can be set to: a list of the section, or the circles' own choices. */
export function listOf({ circles }: BrowseSection, lists: OptionLists, key: ChoiceKey): OptionList {
  const own = lists[key]
  if (own) return own
  const options = circles.options.filter((circle) => circle.key === key)
  return options.length > 0 ? { options } : NOTHING
}

/** What a filter is set to, as the page says it. A choice whose list has not come yet is said as the server writes it. */
export function valueLabel(section: BrowseSection, lists: OptionLists, filters: Filters, key: FilterKey): string {
  if (isRangeKey(key)) return rangeLabel(filters[key] ?? [null, null], key)
  if (isPlaceKey(key)) return filters[key]?.name ?? ''
  if (isSwitchKey(key)) return NAMES[key]
  if (isTextKey(key)) return filters[key] ? BROWSE_TEXTS.number(filters[key].trim()) : ''
  const value = filters[key] ?? ''
  return listOf(section, lists, key).options.find((option) => isSameValue(option.value, value))?.label ?? value
}
