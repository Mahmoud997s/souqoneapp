import { BUS_CONDITIONS, BUS_CONTRACT_TYPES, BUS_FEATURES, BUS_FUEL_TYPES, BUS_TRANSMISSIONS, BUS_TYPES } from '../../../../constants/buses'
import type { BusDetailApi } from '../../../../types/busDetailApi.types'
import type { BusContractView, BusDetailViewModel } from '../../../../types/busDetailViewModel.types'
import type { SpecItemView } from '../../../../types/listingDetail.types'
import { currencySymbol } from '../../../../utils/numberFormat'
import { formatMileage, formatNumberWestern, parseDecimal } from '../../../../utils/listing-detail/formatters'
import { formatRelativeTimeAr } from '../../../../utils/timeAgo'
import { mapDetailLocation } from './mapDetailLocation'
import { imagesOf, labelOf, priceOf, sellerOf, specItemsOf, stringsOf, textOf } from './mapShared'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'

/** A contract that stands: sold with the bus, and not past its end. */
function isContractOpen(api: BusDetailApi, now: Date): boolean {
  if (api.dealType !== 'SALE' || !api.hasContract) return false
  if (!api.contractExpiry) return true
  const ends = new Date(api.contractExpiry).getTime()
  return isNaN(ends) || ends >= now.getTime()
}

/** A guest is told that there is a contract, never its figures. */
function guestContract(monthly: BusDetailApi['contractMonthly']): BusContractView {
  if (monthly === undefined || monthly === null) return { access: 'locked' }
  return (parseDecimal(monthly) ?? 0) > 0 ? { access: 'locked' } : { access: 'hidden' }
}

/**
 * The contract sold with a bus: hidden without one, with an ended one or with no income, locked for a
 * guest, and written out for a member.
 */
function mapContract(api: BusDetailApi, opts: { isAuthenticated: boolean; now?: Date }): BusContractView {
  if (!isContractOpen(api, opts.now ?? new Date())) return { access: 'hidden' }
  if (!opts.isAuthenticated) return guestContract(api.contractMonthly)
  const monthlyIncome = parseDecimal(api.contractMonthly)
  if (monthlyIncome === undefined || monthlyIncome <= 0) return { access: 'hidden' }
  return {
    access: 'visible',
    clientName: textOf(api.contractClient),
    monthlyIncome,
    durationMonths: api.contractDuration ?? undefined,
    expiryIso: api.contractExpiry || undefined,
  }
}

/** Whether a driver comes with it is said of a bus that is rented or sold with a contract. */
function driverOf(api: BusDetailApi): string | undefined {
  const isDriven = api.dealType === 'RENTAL' || (api.dealType === 'SALE' && api.hasContract)
  if (!isDriven || api.withDriver === undefined || api.withDriver === null) return undefined
  return api.withDriver ? 'مع سائق' : 'بدون سائق'
}

function specItems(api: BusDetailApi): SpecItemView[] {
  return specItemsOf([
    ['busType', 'نوع الباص', labelOf(BUS_TYPES, api.busType)],
    ['make', 'الشركة المصنعة', textOf(api.make)],
    ['model', 'الموديل', textOf(api.model)],
    ['year', 'سنة الصنع', api.year ? String(api.year) : undefined],
    ['capacity', 'سعة الركاب', api.capacity ? countAr(api.capacity, COUNT_WORDS.passenger) : undefined],
    ['condition', 'الحالة', labelOf(BUS_CONDITIONS, api.condition)],
    ['contractType', 'نوع العقد', labelOf(BUS_CONTRACT_TYPES, api.contractType)],
    ['transmission', 'ناقل الحركة', labelOf(BUS_TRANSMISSIONS, api.transmission)],
    ['fuelType', 'نوع الوقود', labelOf(BUS_FUEL_TYPES, api.fuelType)],
    ['mileage', 'الممشى', formatMileage(api.mileage) || undefined],
    ['plateNumber', 'رقم اللوحة', textOf(api.plateNumber)],
    ['withDriver', 'سائق', driverOf(api)],
  ])
}

function featureLabel(id: string): string {
  return BUS_FEATURES.find((item) => item.id.toLowerCase() === id.toLowerCase())?.label ?? id
}

/** The bus's answer as its page reads it. */
export function mapBusDetail(api: BusDetailApi, opts: { isAuthenticated: boolean; now?: Date }): BusDetailViewModel {
  return {
    id: String(api.id),
    version: api.version ?? 1,
    status: api.status,
    title: api.title || '',
    description: api.description || '',
    dealType: api.dealType,
    hasContract: Boolean(api.hasContract),
    conditionLabel: labelOf(BUS_CONDITIONS, api.condition),
    price: priceOf({
      currency: currencySymbol(api.currency),
      isNegotiable: Boolean(api.isPriceNegotiable),
      isRental: api.dealType === 'RENTAL',
      price: api.price,
      dailyPrice: api.dailyPrice,
      monthlyPrice: api.monthlyPrice,
    }),
    images: imagesOf(api.images),
    location: mapDetailLocation(api),
    seller: sellerOf(api.user),
    whatsappEnabled: api.whatsappEnabled === true,
    postedAtLabel: formatRelativeTimeAr(api.createdAt, opts.now),
    viewCount: api.viewCount ?? 0,
    year: api.year ?? undefined,
    capacity: api.capacity ?? undefined,
    mileageLabel: formatMileage(api.mileage) || undefined,
    specItems: specItems(api),
    featureLabels: stringsOf(api.features).map(featureLabel),
    contract: mapContract(api, opts),
  }
}
