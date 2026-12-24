import {
  BUS_BUYER_SAFETY_TIPS,
  BUS_SELLER_SAFETY_TIPS,
  BUYER_SAFETY_TIPS_TITLE,
  SELLER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { BusDetailApi } from '../../../../types/busDetailApi.types'
import type { BusDetailViewModel } from '../../../../types/busDetailViewModel.types'
import { formatNumberWestern } from '../../../../utils/numberFormat'
import { AD_SUBJECT, type DetailSection } from '../detailSection'
import type { Fact, IconName, Rental } from '../detailPage.types'
import type { SectionContent } from '../sectionContent.types'
import { busContract } from './busContract'
import { dealTags, extraFeatures, labelValues, priceCaption, sharedContent, SPECS_TITLE } from './shared'

export const BUS_SECTION: DetailSection = {
  section: 'bus',
  subject: AD_SUBJECT,
  browseRoute: '/buses/browse',
  browseLabel: 'تصفح الحافلات',
  loading: ['summary', 'facts', 'description', 'specs'],
}

function factsOf(vm: BusDetailViewModel): Fact[] {
  const facts: readonly (readonly [IconName, string, string | undefined])[] = [
    ['people-outline', 'المقاعد', vm.capacity ? formatNumberWestern(vm.capacity) : undefined],
    ['calendar-outline', 'السنة', vm.year ? String(vm.year) : undefined],
    ['speedometer-outline', 'الممشى', vm.mileageLabel],
    ['shield-checkmark-outline', 'الحالة', vm.conditionLabel],
  ]
  return facts.flatMap(([icon, label, value]) => (value ? [{ icon, label, value }] : []))
}

/** A bus for rent: what it costs by the day and month, and whether a driver comes with it. */
function rentalOf(vm: BusDetailViewModel, raw: BusDetailApi): Rental | null {
  if (vm.dealType !== 'RENTAL') return null
  const { dailyRate, monthlyRate } = vm.price
  const rates = [
    ...(dailyRate ? [{ label: 'يومي', value: dailyRate.formatted }] : []),
    ...(monthlyRate ? [{ label: 'شهري', value: monthlyRate.formatted }] : []),
  ]
  const terms = raw.withDriver == null ? [] : [{ label: 'السائق', value: raw.withDriver ? 'مع سائق' : 'بدون سائق' }]
  return rates.length > 0 || terms.length > 0 ? { rates, terms, badge: null, cancellation: null } : null
}

export function busContent(vm: BusDetailViewModel, raw: BusDetailApi, now: Date): SectionContent {
  const price = { caption: priceCaption(vm.dealType), text: vm.price.fullPriceLabel }
  const rental = rentalOf(vm, raw)
  // The deal is the summary's tag, and a rental's driver is in its own card.
  const elsewhere = rental ? ['dealType', 'withDriver'] : ['dealType']
  const items = vm.specsSections.flatMap((section) => section.items)
  return {
    ...sharedContent(vm, raw, dealTags(vm.dealType, vm.conditionLabel, vm.hasContract), price),
    section: BUS_SECTION.section,
    subject: BUS_SECTION.subject,
    entityType: 'BUS_LISTING',
    route: `/buses/${vm.id}`,
    browseRoute: BUS_SECTION.browseRoute,
    category: 'buses',
    requestLabel: vm.dealType === 'WANTED' ? 'طلب بدون صور' : null,
    facts: factsOf(vm),
    // The features are the items that carry no value of their own.
    specsTitle: SPECS_TITLE,
    specs: labelValues(items.filter(({ key, value }) => value && !elsewhere.includes(key))),
    rental,
    wanted: [],
    contract: busContract(vm.contract, vm.price, now),
    features: extraFeatures(items.filter(({ value }) => !value).map(({ label }) => label)),
    schedule: null,
    website: null,
    reportModel: 'busListing',
    safety: {
      buyer: { title: BUYER_SAFETY_TIPS_TITLE, tips: BUS_BUYER_SAFETY_TIPS },
      owner: { title: SELLER_SAFETY_TIPS_TITLE, tips: BUS_SELLER_SAFETY_TIPS },
    },
  }
}
