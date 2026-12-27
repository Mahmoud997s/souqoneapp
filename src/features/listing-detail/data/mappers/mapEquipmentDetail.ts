import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CONDITIONS,
  POPULAR_EQUIPMENT_FEATURES,
  RENTAL_DURATIONS,
} from '../../../../constants/equipment'
import { getEquipmentMakeLabel } from '../../../../constants/equipmentMakes'
import type { EquipmentDetailApi } from '../../../../types/equipmentDetailApi.types'
import type { EquipmentDetailViewModel, EquipmentRentalView, EquipmentWantedView } from '../../../../types/equipmentDetailViewModel.types'
import type { PriceView, SpecItemView } from '../../../../types/listingDetail.types'
import { currencySymbol, formatPriceAmount } from '../../../../utils/numberFormat'
import { formatNumberWestern, parseDecimal } from '../../../../utils/listing-detail/formatters'
import { formatRelativeTimeAr } from '../../../../utils/timeAgo'
import { mapDetailLocation } from './mapDetailLocation'
import { imagesOf, labelOf, numberOf, priceOf, sellerOf, specItemsOf, stringsOf, textOf } from './mapShared'
import { stripMarkdown } from './stripMarkdown'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'

/** 2500 reads «2,500 ساعة». */
export function formatHoursUsed(hours: number | null | undefined): string | undefined {
  if (hours === null || hours === undefined || isNaN(hours)) return undefined
  return countAr(hours, COUNT_WORDS.hour)
}

/** A rental is asked by its rates and a sale by its price. A request has a budget instead. */
function mapPrice(raw: EquipmentDetailApi): PriceView {
  const isRental = raw.dealType === 'RENTAL'
  return priceOf({
    currency: currencySymbol(raw.currency),
    isNegotiable: Boolean(raw.isPriceNegotiable),
    isRental,
    price: isRental || raw.dealType === 'WANTED' ? undefined : raw.price,
    dailyPrice: raw.dailyPrice,
    monthlyPrice: raw.monthlyPrice,
  })
}

function mapRental(raw: EquipmentDetailApi, { dailyRate, monthlyRate }: PriceView): EquipmentRentalView | null {
  if (raw.dealType !== 'RENTAL') return null
  return {
    dailyPriceFormatted: dailyRate?.formatted,
    monthlyPriceFormatted: monthlyRate?.formatted,
    operatorLabel: raw.withOperator ? 'مع مشغّل' : 'بدون مشغّل',
    deliveryAvailable: Boolean(raw.deliveryAvailable),
  }
}

function budgetRangeOf(min: number | undefined, max: number | undefined, currency: string): string | undefined {
  const written = (amount: number) => formatPriceAmount(amount, currency)
  if (min !== undefined && max !== undefined) return `${written(min)} - ${written(max)}`
  if (min !== undefined) return `من ${written(min)}`
  return max === undefined ? undefined : `حتى ${written(max)}`
}

function mapWanted(raw: EquipmentDetailApi): EquipmentWantedView | null {
  if (raw.dealType !== 'WANTED') return null
  const budgetMin = parseDecimal(raw.budgetMin)
  const budgetMax = parseDecimal(raw.budgetMax)
  const quantity = numberOf(raw.quantity)
  return {
    budgetMin,
    budgetMax,
    budgetRangeFormatted: budgetRangeOf(budgetMin, budgetMax, currencySymbol(raw.currency)),
    rentalDurationLabel: labelOf(RENTAL_DURATIONS, raw.rentalDuration),
    startDate: raw.startDate || undefined,
    endDate: raw.endDate || undefined,
    quantityFormatted: quantity === undefined ? undefined : `${formatNumberWestern(quantity)} عدد`,
    siteDetails: textOf(raw.siteDetails),
  }
}

function specItems(raw: EquipmentDetailApi): SpecItemView[] {
  return specItemsOf([
    ['equipmentType', 'نوع المعدة', labelOf(EQUIPMENT_CATEGORIES, raw.equipmentType)],
    ['make', 'الشركة المصنعة', getEquipmentMakeLabel(raw.make)],
    ['model', 'الموديل', textOf(raw.model)],
    ['year', 'سنة الصنع', raw.year ? String(raw.year) : undefined],
    ['condition', 'الحالة', labelOf(EQUIPMENT_CONDITIONS, raw.condition)],
    ['hoursUsed', 'ساعات العمل', formatHoursUsed(numberOf(raw.hoursUsed))],
    ['capacity', 'السعة / الحمولة', textOf(raw.capacity)],
    ['power', 'القوة', textOf(raw.power)],
    ['weight', 'الوزن', textOf(raw.weight)],
  ])
}

function featureLabel(feature: string): string {
  return POPULAR_EQUIPMENT_FEATURES.find((known) => known.toLowerCase() === feature.toLowerCase()) ?? feature
}

/** The equipment's answer as its page reads it. */
export function mapEquipmentDetail(api: EquipmentDetailApi, opts?: { now?: Date }): EquipmentDetailViewModel {
  const price = mapPrice(api)
  return {
    id: String(api.id),
    version: api.version ?? 1,
    status: api.status,
    title: api.title || '',
    description: stripMarkdown(api.description || ''),
    dealType: api.dealType,
    conditionLabel: labelOf(EQUIPMENT_CONDITIONS, api.condition),
    price,
    images: imagesOf(api.images),
    location: mapDetailLocation(api),
    seller: sellerOf(api.user),
    whatsappEnabled: api.whatsappEnabled === true,
    postedAtLabel: formatRelativeTimeAr(api.createdAt, opts?.now),
    viewCount: api.viewCount ?? 0,
    equipmentTypeLabel: labelOf(EQUIPMENT_CATEGORIES, api.equipmentType) ?? api.equipmentType,
    make: api.make || undefined,
    year: api.year ?? undefined,
    hoursUsed: numberOf(api.hoursUsed),
    specItems: specItems(api),
    featureLabels: stringsOf(api.features).map(featureLabel),
    rental: mapRental(api, price),
    wanted: mapWanted(api),
  }
}
