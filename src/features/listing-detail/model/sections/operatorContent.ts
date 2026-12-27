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
import type { OperatorDetails, OperatorPageContent } from '../sectionContent.types'
import { sharedContent, presentRows } from './shared'
import { countAr, countedWordAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'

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
  if (vm.experienceYears !== undefined) {
    const years = countedWordAr(vm.experienceYears, COUNT_WORDS.year)
    stats.push({ label: `${years} خبرة`, value: formatNumberWestern(vm.experienceYears) })
  }
  if (rating) stats.push({ label: countAr(rating.count, COUNT_WORDS.review), value: rating.average.toFixed(1) })
  stats.push({ label: countedWordAr(vm.viewCount, COUNT_WORDS.view), value: formatNumberWestern(vm.viewCount) })
  return stats
}

/** The wage by the hour and by the day, for those the operator gave. */
function ratesOf({ rates }: OperatorDetailViewModel): LabelValue[] {
  const symbol = currencySymbol(rates.currency)
  const written = (amount: number | undefined) => (amount === undefined ? undefined : `${formatNumberWestern(amount)} ${symbol}`)
  return presentRows([
    ['بالساعة', written(rates.hourlyRate)],
    ['باليوم', written(rates.dailyRate)],
  ])
}

function skillsOf({ equipment, specializations }: OperatorDetailViewModel): LabelValue[] {
  return presentRows([
    ['أنواع المعدات', equipment.join('، ')],
    ['التخصصات', specializations.join('، ')],
  ])
}

function operatorOf(vm: OperatorDetailViewModel): OperatorDetails {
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
    skills: skillsOf(vm),
    certificates: vm.certifications.map(({ key, label, imageUrl }) => ({ key, label, imageUrl: imageUrl ?? null })),
    rates: { rates: ratesOf(vm), isNegotiable: vm.rates.isNegotiable },
    deletionRequestedLabel: vm.pendingDeletion?.requestedAtLabel ?? null,
  }
}

export function operatorContent(vm: OperatorDetailViewModel, raw: OperatorDetailApi): OperatorPageContent {
  const price = { caption: '', text: vm.rates.primaryLabel }
  const source = { ...vm, images: [], price: { isNegotiable: vm.rates.isNegotiable } }
  return {
    ...sharedContent(source, raw, [], price),
    section: OPERATOR_SECTION.section,
    subject: OPERATOR_SECTION.subject,
    entityType: 'OPERATOR_LISTING',
    route: `/equipment/operators/${vm.id}`,
    browseRoute: OPERATOR_SECTION.browseRoute,
    category: 'operators',
    requestLabel: null,
    operator: operatorOf(vm),
    reportModel: 'operatorListing',
    safety: {
      buyer: { title: OPERATOR_HIRER_SAFETY_TIPS_TITLE, tips: OPERATOR_HIRER_SAFETY_TIPS },
      owner: { title: OPERATOR_OWNER_SAFETY_TIPS_TITLE, tips: OPERATOR_OWNER_SAFETY_TIPS },
    },
  }
}
