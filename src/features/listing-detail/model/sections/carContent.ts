import { CANCELLATION_POLICIES } from '../../../../constants/cars'
import {
  BUYER_SAFETY_TIPS,
  BUYER_SAFETY_TIPS_TITLE,
  SELLER_SAFETY_TIPS,
  SELLER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { CarDetailApi } from '../../../../types/carDetailApi.types'
import type { CarDetailViewModel } from '../../../../types/carDetailViewModel.types'
import { SPEC_SECTION_TITLES } from '../../data/mappers/mapCarDetail'
import { AD_SUBJECT, type DetailSection } from '../detailSection'
import type { Fact, IconName, Rental } from '../detailPage.types'
import type { AdContent } from '../sectionContent.types'
import {
  dealTags,
  extraFeatures,
  itemsOf,
  labelValues,
  priceCaption,
  sharedContent,
  SPECS_TITLE,
  presentRows,
} from './shared'

export const CAR_SECTION: DetailSection = {
  section: 'car',
  subject: AD_SUBJECT,
  browseRoute: '/cars/browse',
  browseLabel: 'تصفح السيارات',
  loading: ['summary', 'facts', 'description', 'specs'],
}

/** The quick facts of a car, in the order they are read. */
const FACT_ICONS: readonly (readonly [string, IconName])[] = [
  ['mileage', 'speedometer-outline'],
  ['transmission', 'cog-outline'],
  ['fuelType', 'water-outline'],
  ['year', 'calendar-outline'],
]

function factsOf(vm: CarDetailViewModel): Fact[] {
  return FACT_ICONS.flatMap(([key, icon]) => {
    const spec = vm.keySpecs.find((item) => item.key === key)
    return spec ? [{ icon, label: spec.label, value: spec.value }] : []
  })
}

/** A car for rent: its rates and terms. A rate left on a car that is now sold outright is not said. */
function rentalOf(vm: CarDetailViewModel, raw: CarDetailApi): Rental | null {
  if (vm.dealType !== 'RENTAL') return null
  const { dailyRate, monthlyRate } = vm.price
  const rates = presentRows([
    ['يومي', dailyRate?.formatted],
    ['شهري', monthlyRate?.formatted],
  ])
  const terms = labelValues(itemsOf(vm.specsSections, SPEC_SECTION_TITLES.rental))
  if (rates.length === 0 && terms.length === 0) return null
  const policy = CANCELLATION_POLICIES.findIndex(({ value }) => value === raw.cancellationPolicy?.toUpperCase())
  return { rates, terms, badge: null, cancellation: policy === -1 ? null : policy }
}

export function carContent(vm: CarDetailViewModel, raw: CarDetailApi): AdContent {
  const price = { caption: priceCaption(vm.dealType), text: vm.price.fullPriceLabel }
  return {
    ...sharedContent(vm, raw, dealTags(vm.dealType, vm.conditionLabel), price),
    section: CAR_SECTION.section,
    subject: CAR_SECTION.subject,
    entityType: 'LISTING',
    route: `/cars/${vm.id}`,
    browseRoute: CAR_SECTION.browseRoute,
    category: 'cars',
    requestLabel: vm.dealType === 'WANTED' ? 'طلب شراء بدون صور' : null,
    facts: factsOf(vm),
    specsTitle: SPECS_TITLE,
    specs: labelValues(itemsOf(vm.specsSections, SPEC_SECTION_TITLES.basic, SPEC_SECTION_TITLES.specs)),
    rental: rentalOf(vm, raw),
    wanted: [],
    contract: null,
    features: extraFeatures(itemsOf(vm.specsSections, SPEC_SECTION_TITLES.features).map(({ label }) => label)),
    schedule: null,
    website: null,
    reportModel: 'listing',
    safety: {
      buyer: { title: BUYER_SAFETY_TIPS_TITLE, tips: BUYER_SAFETY_TIPS },
      owner: { title: SELLER_SAFETY_TIPS_TITLE, tips: SELLER_SAFETY_TIPS },
    },
  }
}
