import { CAR_FEATURE_KEYS } from '../../../../constants/cars'
import { getDealTypeLabel } from '../../../../constants/options/dealType'
import {
  BUYER_SAFETY_TIPS,
  BUYER_SAFETY_TIPS_TITLE,
  SELLER_SAFETY_TIPS,
  SELLER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { CarDetailApi } from '../../../../types/carDetailApi.types'
import type { CarDetailViewModel, SpecItemView } from '../../../../types/carDetailViewModel.types'
import { extractModerationHiddenInfo } from '../../../../utils/moderationErrors'
import { SPEC_SECTION_TITLES } from '../../../../utils/listing-detail/mapCarDetail'
import type { Fact, IconName, Rental, SummaryPrice } from '../detailPage.types'
import type { SectionContent } from '../sectionContent.types'

export const CAR_BROWSE_ROUTE = '/cars/browse'

/** The quick facts of a car, in the order they are read. */
const FACT_ICONS: readonly (readonly [string, IconName])[] = [
  ['mileage', 'speedometer-outline'],
  ['transmission', 'cog-outline'],
  ['fuelType', 'water-outline'],
  ['year', 'calendar-outline'],
]

const PRICE_CAPTIONS: Record<string, string> = {
  SALE: 'السعر المطلوب',
  RENTAL: 'سعر الإيجار',
  WANTED: 'الميزانية المتوقعة',
}

function featureIcon(featureId: string): IconName {
  return CAR_FEATURE_KEYS.find((feature) => feature.id === featureId)?.icon ?? 'checkmark-circle-outline'
}

function itemsOf(vm: CarDetailViewModel, ...titles: string[]): SpecItemView[] {
  return vm.specsSections.filter((section) => titles.includes(section.title)).flatMap((section) => section.items)
}

function factsOf(vm: CarDetailViewModel): Fact[] {
  return FACT_ICONS.flatMap(([key, icon]) => {
    const spec = vm.keySpecs.find((item) => item.key === key)
    return spec ? [{ icon, label: spec.label, value: spec.value }] : []
  })
}

function rentalOf(vm: CarDetailViewModel): Rental | null {
  const { dailyRate, monthlyRate } = vm.price
  const rates = [
    ...(dailyRate ? [{ label: 'يومي', value: dailyRate.formatted }] : []),
    ...(monthlyRate ? [{ label: 'شهري', value: monthlyRate.formatted }] : []),
  ]
  const terms = itemsOf(vm, SPEC_SECTION_TITLES.rental)
  return rates.length > 0 || terms.length > 0 ? { rates, terms } : null
}

function priceOf(vm: CarDetailViewModel): SummaryPrice {
  return {
    caption: PRICE_CAPTIONS[vm.dealType ?? ''] ?? PRICE_CAPTIONS.SALE,
    text: vm.price.fullPriceLabel,
    isNegotiable: vm.price.isNegotiable,
  }
}

function placeOf({ location }: CarDetailViewModel): SectionContent['place'] {
  const { governorateName, wilayaName, fullLocationText: text, latitude, longitude } = location
  const point = latitude !== undefined && longitude !== undefined ? { latitude, longitude } : undefined
  // The country's name alone says nothing about where the ad is.
  return governorateName || wilayaName || point ? { text, point } : null
}

export function carContent(vm: CarDetailViewModel, raw: CarDetailApi): SectionContent {
  const moderation = extractModerationHiddenInfo(raw)
  return {
    id: vm.id,
    section: 'car',
    entityType: 'LISTING',
    route: `/cars/${vm.id}`,
    images: vm.images,
    category: 'cars',
    whatsappEnabled: vm.whatsappEnabled,
    isRequest: vm.dealType === 'WANTED',
    status: vm.status,
    hiddenByModeration: moderation.hiddenByModeration,
    moderationReason: moderation.moderationReason,
    createdAt: raw.createdAt ?? null,
    summary: {
      tags: [getDealTypeLabel(vm.dealType), vm.conditionLabel].filter((tag): tag is string => Boolean(tag)),
      title: vm.title,
      price: priceOf(vm),
      place: vm.location.fullLocationText,
      postedAt: vm.postedAtLabel,
      views: vm.viewCount,
    },
    facts: factsOf(vm),
    description: vm.description,
    specs: itemsOf(vm, SPEC_SECTION_TITLES.basic, SPEC_SECTION_TITLES.specs).map(({ label, value }) => ({ label, value })),
    rental: rentalOf(vm),
    features: itemsOf(vm, SPEC_SECTION_TITLES.features).map(({ key, label }) => ({ label, icon: featureIcon(key) })),
    place: placeOf(vm),
    seller: vm.seller,
    browseRoute: CAR_BROWSE_ROUTE,
    reportModel: 'listing',
    safety: {
      buyer: { title: BUYER_SAFETY_TIPS_TITLE, tips: BUYER_SAFETY_TIPS },
      owner: { title: SELLER_SAFETY_TIPS_TITLE, tips: SELLER_SAFETY_TIPS },
    },
  }
}
