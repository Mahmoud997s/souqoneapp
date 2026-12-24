import { getEquipmentMakeLabel } from '../../../../constants/equipmentMakes'
import {
  EQUIPMENT_BUYER_SAFETY_TIPS,
  EQUIPMENT_BUYER_SAFETY_TIPS_TITLE,
  EQUIPMENT_RENTER_SAFETY_TIPS,
  EQUIPMENT_RENTER_SAFETY_TIPS_TITLE,
  EQUIPMENT_SELLER_SAFETY_TIPS,
  EQUIPMENT_SELLER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { EquipmentDetailApi } from '../../../../types/equipmentDetailApi.types'
import type { EquipmentDetailViewModel, EquipmentWantedView } from '../../../../types/equipmentDetailViewModel.types'
import { formatNumberWestern, PRICE_ON_REQUEST } from '../../../../utils/numberFormat'
import type { Fact, IconName, LabelValue, Rental } from '../detailPage.types'
import type { SectionContent } from '../sectionContent.types'
import { calendarDate, dealTags, labelValues, priceCaption, sharedContent } from './shared'

export const EQUIPMENT_BROWSE_ROUTE = '/equipment/browse'

/** Said elsewhere on the page: the summary, the rental card and the location card. */
const ELSEWHERE = ['dealType', 'withOperator', 'deliveryAvailable', 'governorate', 'wilaya']

const BUYER = { title: EQUIPMENT_BUYER_SAFETY_TIPS_TITLE, tips: EQUIPMENT_BUYER_SAFETY_TIPS }
const RENTER = { title: EQUIPMENT_RENTER_SAFETY_TIPS_TITLE, tips: EQUIPMENT_RENTER_SAFETY_TIPS }
const SELLER = { title: EQUIPMENT_SELLER_SAFETY_TIPS_TITLE, tips: EQUIPMENT_SELLER_SAFETY_TIPS }

/** On a request the reader is the one who supplies, and its owner the one who buys. */
function safetyOf(dealType: string | undefined): SectionContent['safety'] {
  if (dealType === 'WANTED') return { buyer: SELLER, owner: BUYER }
  return { buyer: dealType === 'RENTAL' ? RENTER : BUYER, owner: SELLER }
}

function factsOf(vm: EquipmentDetailViewModel): Fact[] {
  const facts: readonly (readonly [IconName, string, string | undefined])[] = [
    ['construct-outline', 'النوع', vm.equipmentTypeLabel],
    ['calendar-outline', 'السنة', vm.year ? String(vm.year) : undefined],
    ['timer-outline', 'الساعات', vm.hoursUsed === undefined ? undefined : formatNumberWestern(vm.hoursUsed)],
    ['business-outline', 'الشركة', getEquipmentMakeLabel(vm.make)],
  ]
  return facts.flatMap(([icon, label, value]) => (value ? [{ icon, label, value }] : []))
}

function rentalOf(vm: EquipmentDetailViewModel): Rental | null {
  const { rental, operatorBadge } = vm
  if (!rental) return null
  return {
    rates: [
      ...(rental.dailyPriceFormatted ? [{ label: 'يومي', value: rental.dailyPriceFormatted }] : []),
      ...(rental.monthlyPriceFormatted ? [{ label: 'شهري', value: rental.monthlyPriceFormatted }] : []),
    ],
    terms: [{ label: 'التوصيل لموقع العمل', value: rental.deliveryAvailable ? 'متاح' : 'غير متاح' }],
    badge: operatorBadge?.label ?? null,
    cancellation: null,
  }
}

function budgetOf(wanted: EquipmentWantedView | null): string | undefined {
  if (wanted?.budgetMin !== undefined && wanted.budgetMax !== undefined) {
    return `من ${formatNumberWestern(wanted.budgetMin)} إلى ${wanted.budgetMaxFormatted}`
  }
  return wanted?.budgetRangeFormatted
}

function wantedRows(wanted: EquipmentWantedView | null): LabelValue[] {
  if (!wanted) return []
  const rows: readonly (readonly [string, string | null | undefined])[] = [
    ['الميزانية', wanted.budgetRangeFormatted],
    ['مدة الإيجار', wanted.rentalDurationLabel],
    ['الكمية', wanted.quantityFormatted],
    ['تاريخ البدء', calendarDate(wanted.startDate)],
    ['تاريخ الانتهاء', calendarDate(wanted.endDate)],
    ['تفاصيل الموقع', wanted.siteDetails],
  ]
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []))
}

export function equipmentContent(vm: EquipmentDetailViewModel, raw: EquipmentDetailApi): SectionContent {
  const isWanted = vm.dealType === 'WANTED'
  const price = {
    caption: priceCaption(vm.dealType),
    text: isWanted ? budgetOf(vm.wanted) ?? PRICE_ON_REQUEST : vm.price.fullPriceLabel,
  }
  const items = vm.specsSections.flatMap((section) => section.items)
  return {
    ...sharedContent(vm, raw, dealTags(vm.dealType, vm.conditionLabel), price),
    section: 'equipment',
    entityType: 'EQUIPMENT_LISTING',
    route: `/equipment/${vm.id}`,
    browseRoute: EQUIPMENT_BROWSE_ROUTE,
    category: 'equipment',
    requestLabel: isWanted ? 'طلب بدون صور' : null,
    facts: factsOf(vm),
    // The features are the items that carry no value of their own.
    specs: labelValues(items.filter(({ key, value }) => value && !ELSEWHERE.includes(key))),
    rental: rentalOf(vm),
    wanted: wantedRows(vm.wanted),
    contract: null,
    features: items.filter(({ value }) => !value).map(({ label }) => label),
    reportModel: 'equipmentListing',
    safety: safetyOf(vm.dealType),
  }
}
