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
import { rangePrice } from '../../../../utils/listing-detail/formatters'
import { formatNumberWestern, PRICE_ON_REQUEST } from '../../../../utils/numberFormat'
import { AD_SUBJECT, type DetailSection } from '../detailSection'
import type { Fact, IconName, LabelValue, Rental, SummaryPrice } from '../detailPage.types'
import type { SectionContent } from '../sectionContent.types'
import { calendarDate, dealSafety, dealTags, extraFeatures, labelValues, priceCaption, sharedContent, SPECS_TITLE } from './shared'

export const EQUIPMENT_SECTION: DetailSection = {
  section: 'equipment',
  subject: AD_SUBJECT,
  browseRoute: '/equipment/browse',
  browseLabel: 'تصفح المعدات',
  loading: ['summary', 'facts', 'description', 'specs'],
}

/** Said elsewhere on the page: the summary, the rental card and the location card. */
const ELSEWHERE = ['dealType', 'withOperator', 'deliveryAvailable', 'governorate', 'wilaya']

const BUYER = { title: EQUIPMENT_BUYER_SAFETY_TIPS_TITLE, tips: EQUIPMENT_BUYER_SAFETY_TIPS }
const RENTER = { title: EQUIPMENT_RENTER_SAFETY_TIPS_TITLE, tips: EQUIPMENT_RENTER_SAFETY_TIPS }
const SELLER = { title: EQUIPMENT_SELLER_SAFETY_TIPS_TITLE, tips: EQUIPMENT_SELLER_SAFETY_TIPS }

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

function budgetOf(wanted: EquipmentWantedView | null, currency: string): Pick<SummaryPrice, 'text' | 'range'> {
  if (wanted?.budgetMin !== undefined && wanted.budgetMax !== undefined) {
    return rangePrice(wanted.budgetMin, wanted.budgetMax, currency)
  }
  return { text: wanted?.budgetRangeFormatted ?? PRICE_ON_REQUEST }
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
    ...(isWanted ? budgetOf(vm.wanted, vm.price.currency) : { text: vm.price.fullPriceLabel }),
  }
  const items = vm.specsSections.flatMap((section) => section.items)
  return {
    ...sharedContent(vm, raw, dealTags(vm.dealType, vm.conditionLabel), price),
    section: EQUIPMENT_SECTION.section,
    subject: EQUIPMENT_SECTION.subject,
    entityType: 'EQUIPMENT_LISTING',
    route: `/equipment/${vm.id}`,
    browseRoute: EQUIPMENT_SECTION.browseRoute,
    category: 'equipment',
    requestLabel: isWanted ? 'طلب بدون صور' : null,
    facts: factsOf(vm),
    // The features are the items that carry no value of their own.
    specsTitle: SPECS_TITLE,
    specs: labelValues(items.filter(({ key, value }) => value && !ELSEWHERE.includes(key))),
    rental: rentalOf(vm),
    wanted: wantedRows(vm.wanted),
    contract: null,
    features: extraFeatures(items.filter(({ value }) => !value).map(({ label }) => label)),
    schedule: null,
    website: null,
    reportModel: 'equipmentListing',
    safety: dealSafety(vm.dealType, vm.dealType === 'RENTAL' ? RENTER : BUYER, SELLER),
  }
}
