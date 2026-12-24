import {
  OPERATOR_HIRER_SAFETY_TIPS,
  OPERATOR_HIRER_SAFETY_TIPS_TITLE,
  OPERATOR_OWNER_SAFETY_TIPS,
  OPERATOR_OWNER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { OperatorDetailApi } from '../../../../types/operatorDetailApi.types'
import type { OperatorDetailViewModel } from '../../../../types/operatorDetailViewModel.types'
import { currencySymbol, formatNumberWestern, normalizeArabicIndicDigits } from '../../../../utils/numberFormat'
import { PROFILE_SUBJECT, type DetailSection } from '../detailSection'
import type { LabelValue, Rating } from '../detailPage.types'
import type { OperatorContent, SectionContent } from '../sectionContent.types'
import { sharedContent } from './shared'

export const OPERATOR_SECTION: DetailSection = {
  section: 'operator',
  subject: PROFILE_SUBJECT,
  browseRoute: '/equipment/operators/browse',
  browseLabel: 'تصفح المشغّلين',
  loading: ['profile', 'availability', 'description', 'certificates'],
}

function ratingOf({ averageRating, reviewCount }: OperatorDetailViewModel): Rating | null {
  return averageRating !== null && reviewCount > 0 ? { average: averageRating, count: reviewCount } : null
}

function statsOf(vm: OperatorDetailViewModel, rating: Rating | null): LabelValue[] {
  const stats: LabelValue[] = []
  if (vm.experienceYears !== undefined) stats.push({ label: 'سنة خبرة', value: formatNumberWestern(vm.experienceYears) })
  if (rating) stats.push({ label: `${formatNumberWestern(rating.count)} تقييم`, value: rating.average.toFixed(1) })
  stats.push({ label: 'مشاهدة', value: formatNumberWestern(vm.viewCount) })
  return stats
}

/** The wage by the hour and by the day, for those the operator gave. */
function ratesOf({ rates }: OperatorDetailViewModel): LabelValue[] {
  const symbol = currencySymbol(rates.currency)
  const given: readonly (readonly [string, number | undefined])[] = [
    ['بالساعة', rates.hourlyRate],
    ['باليوم', rates.dailyRate],
  ]
  return given.flatMap(([label, amount]) => (amount === undefined ? [] : [{ label, value: `${formatNumberWestern(amount)} ${symbol}` }]))
}

function operatorOf(vm: OperatorDetailViewModel): OperatorContent {
  const rating = ratingOf(vm)
  return {
    rating,
    profile: {
      name: vm.title,
      imageUrl: vm.profileImageUrl || vm.seller.avatarUrl || null,
      isVerified: vm.seller.isVerified,
      isOnline: vm.isOnline,
      role: vm.operatorTypeLabel,
      stats: statsOf(vm, rating),
      place: normalizeArabicIndicDigits(vm.location.fullLocationText),
    },
    isAvailable: vm.isAvailableForWork,
    certificates: vm.certifications.map(({ key, label, imageUrl }) => ({ key, label, imageUrl: imageUrl ?? null })),
    rates: { rates: ratesOf(vm), isNegotiable: vm.rates.isNegotiable },
    deletionRequestedLabel: vm.pendingDeletion?.requestedAtLabel ?? null,
  }
}

export function operatorContent(vm: OperatorDetailViewModel, raw: OperatorDetailApi): SectionContent {
  const price = { caption: '', text: vm.rates.primaryLabel }
  const source = { ...vm, images: [], price: { isNegotiable: vm.rates.isNegotiable } }
  const skills = [...vm.equipmentTypes.map(({ label }) => label), ...vm.specializations]
  return {
    ...sharedContent(source, raw, [], price),
    section: OPERATOR_SECTION.section,
    subject: OPERATOR_SECTION.subject,
    entityType: 'OPERATOR_LISTING',
    route: `/equipment/operators/${vm.id}`,
    browseRoute: OPERATOR_SECTION.browseRoute,
    category: 'operators',
    requestLabel: null,
    facts: [],
    specsTitle: '',
    specs: [],
    rental: null,
    wanted: [],
    contract: null,
    features: { title: 'المعدات والتخصصات', unit: null, items: [...new Set(skills)] },
    schedule: null,
    website: null,
    operator: operatorOf(vm),
    reportModel: 'operatorListing',
    safety: {
      buyer: { title: OPERATOR_HIRER_SAFETY_TIPS_TITLE, tips: OPERATOR_HIRER_SAFETY_TIPS },
      owner: { title: OPERATOR_OWNER_SAFETY_TIPS_TITLE, tips: OPERATOR_OWNER_SAFETY_TIPS },
    },
  }
}
