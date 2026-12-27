import {
  BUYER_SAFETY_TIPS_TITLE,
  PART_BUYER_SAFETY_TIPS,
  PART_SELLER_SAFETY_TIPS,
  SELLER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { Part } from '../../../../types/listing.types'
import type { PartDetailViewModel } from '../../../../types/partDetailViewModel.types'
import { AD_SUBJECT, type DetailSection } from '../detailSection'
import type { Fact } from '../detailPage.types'
import type { AdContent } from '../sectionContent.types'
import { dealSafety, dealTags, labelValues, priceCaption, sharedContent, presentFacts } from './shared'

export const PART_SECTION: DetailSection = {
  section: 'part',
  subject: AD_SUBJECT,
  browseRoute: '/parts/browse',
  browseLabel: 'تصفح قطع الغيار',
  loading: ['summary', 'facts', 'description', 'specs'],
}

function factsOf(vm: PartDetailViewModel): Fact[] {
  return presentFacts([
    ['shield-checkmark-outline', 'النوع', vm.originalityLabel],
    ['grid-outline', 'الفئة', vm.partCategoryLabel],
    ['car-outline', 'المركبة', vm.compatibleVehicleTypesLabels.join('، ')],
    ['construct-outline', 'الحالة', vm.conditionLabel],
  ])
}

export function partContent(vm: PartDetailViewModel, raw: Part): AdContent {
  const price = { caption: priceCaption(vm.dealType), text: vm.price.fullPriceLabel }
  return {
    ...sharedContent(vm, raw, dealTags(vm.dealType, vm.conditionLabel), price),
    section: PART_SECTION.section,
    subject: PART_SECTION.subject,
    entityType: 'SPARE_PART',
    route: `/parts/${vm.id}`,
    browseRoute: PART_SECTION.browseRoute,
    category: 'parts',
    requestLabel: vm.dealType === 'WANTED' ? 'طلب بدون صور' : null,
    facts: factsOf(vm),
    specsTitle: 'مواصفات القطعة',
    specs: labelValues(vm.specItems),
    rental: null,
    wanted: [],
    contract: null,
    features: { title: 'التوافق', unit: null, items: [...new Set([...vm.compatibleMakesLabels, ...vm.compatibleModels])] },
    schedule: null,
    website: null,
    reportModel: 'sparePart',
    safety: dealSafety(
      vm.dealType,
      { title: BUYER_SAFETY_TIPS_TITLE, tips: PART_BUYER_SAFETY_TIPS },
      { title: SELLER_SAFETY_TIPS_TITLE, tips: PART_SELLER_SAFETY_TIPS },
    ),
  }
}
