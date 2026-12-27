import { carFieldRegistry, type FieldDef } from '../../../../config/listing-detail/carFieldRegistry'
import { CAR_FEATURE_KEYS, FUEL_TYPE_LABELS, TRANSMISSION_LABELS, getCarConditionLabel } from '../../../../constants/cars'
import type { CarDetailApi } from '../../../../types/carDetailApi.types'
import type { CarDetailViewModel } from '../../../../types/carDetailViewModel.types'
import type { SpecItemView, SpecSectionView } from '../../../../types/listingDetail.types'
import { currencySymbol } from '../../../../utils/numberFormat'
import { formatMileage } from '../../../../utils/listing-detail/formatters'
import { formatRelativeTimeAr } from '../../../../utils/timeAgo'
import { mapDetailLocation } from './mapDetailLocation'
import { imagesOf, labelOf, priceOf, sellerOf, specItemsOf, stringsOf } from './mapShared'

const idLabels = (map: Record<string, string>) => Object.entries(map).map(([id, label]) => ({ id, label }))
const TRANSMISSIONS = idLabels(TRANSMISSION_LABELS)
const FUEL_TYPES = idLabels(FUEL_TYPE_LABELS)

const SPEC_SECTION_ORDER: FieldDef['group'][] = ['basic', 'specs', 'features', 'rental', 'location']

export const SPEC_SECTION_TITLES: Record<FieldDef['group'], string> = {
  basic: 'المواصفات الأساسية',
  specs: 'المواصفات الفنية',
  features: 'الميزات الإضافية',
  rental: 'شروط الإيجار',
  location: 'الموقع',
}

/** The items of one field of the registry: a chip for each feature, one row for anything else. */
function itemsOfField(field: FieldDef, raw: CarDetailApi): SpecItemView[] {
  const value = (field.visibleWhen?.(raw) ?? true) ? field.format(raw) : null
  if (!value) return []
  if (field.group !== 'features') return [{ key: field.id, label: field.label, value }]
  return stringsOf(raw.features).map((id) => ({ key: id, label: CAR_FEATURE_KEYS.find((f) => f.id === id)?.label ?? id, value: '' }))
}

/**
 * The grouped specs, from carFieldRegistry (the single source of truth for labels and translations).
 * A group with nothing to say is left out.
 */
function specsSectionsOf(raw: CarDetailApi): SpecSectionView[] {
  return SPEC_SECTION_ORDER.flatMap((group) => {
    const items = carFieldRegistry.filter((field) => field.group === group).flatMap((field) => itemsOfField(field, raw))
    return items.length > 0 ? [{ title: SPEC_SECTION_TITLES[group], items }] : []
  })
}

/** The quick facts shown at the top of the page. */
function keySpecsOf(raw: CarDetailApi): SpecItemView[] {
  return specItemsOf([
    ['year', 'سنة الصنع', raw.year ? String(raw.year) : undefined],
    ['mileage', 'الممشى', formatMileage(raw.mileage) || undefined],
    ['transmission', 'ناقل الحركة', labelOf(TRANSMISSIONS, raw.transmission)],
    ['fuelType', 'الوقود', labelOf(FUEL_TYPES, raw.fuelType)],
  ])
}

/** The car's answer as its page reads it. */
export function mapCarDetail(raw: CarDetailApi): CarDetailViewModel {
  return {
    id: String(raw.id),
    version: raw.version ?? 1,
    status: raw.status,
    title: raw.title || '',
    description: raw.description || '',
    dealType: raw.dealType,
    conditionLabel: getCarConditionLabel(raw.condition),
    price: priceOf({
      currency: currencySymbol(raw.currency),
      isNegotiable: Boolean(raw.isPriceNegotiable),
      isRental: raw.dealType === 'RENTAL',
      price: raw.price,
      dailyPrice: raw.dailyPrice,
      monthlyPrice: raw.monthlyPrice,
    }),
    images: imagesOf(raw.images),
    location: mapDetailLocation(raw),
    seller: sellerOf(raw.seller),
    whatsappEnabled: raw.whatsappEnabled === true,
    postedAtLabel: formatRelativeTimeAr(raw.createdAt),
    viewCount: raw.viewCount,
    keySpecs: keySpecsOf(raw),
    specsSections: specsSectionsOf(raw),
  }
}
