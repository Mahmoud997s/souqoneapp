import {
  SERVICE_CUSTOMER_SAFETY_TIPS,
  SERVICE_CUSTOMER_SAFETY_TIPS_TITLE,
  SERVICE_PROVIDER_SAFETY_TIPS,
  SERVICE_PROVIDER_SAFETY_TIPS_TITLE,
} from '../../../../constants/listing-detail/safetyTips'
import type { ServiceDetailResponse } from '../../../../types/serviceDetailResponse.types'
import type { ServiceDetailViewModel } from '../../../../types/serviceDetailViewModel.types'
import { normalizeArabicIndicDigits } from '../../../../utils/numberFormat'
import { AD_SUBJECT, type DetailSection } from '../detailSection'
import type { LabelValue, Tag } from '../detailPage.types'
import type { SectionContent } from '../sectionContent.types'
import { sharedContent } from './shared'

export const SERVICE_SECTION: DetailSection = {
  section: 'service',
  subject: AD_SUBJECT,
  browseRoute: '/services/browse',
  browseLabel: 'تصفح الخدمات',
  loading: ['summary', 'description', 'specs'],
}

/** A service that comes to the customer. */
const MOBILE = 'خدمة متنقلة'

function tagsOf(vm: ServiceDetailViewModel): Tag[] {
  const service: Tag = { label: 'خدمة', icon: 'construct-outline' }
  return vm.isHomeService ? [service, { label: MOBILE, icon: 'car-outline' }] : [service]
}

function detailsOf(vm: ServiceDetailViewModel): LabelValue[] {
  const rows: readonly (readonly [string, string | undefined])[] = [
    ['نوع الخدمة', vm.serviceTypeLabel],
    ['مقدّم الخدمة', vm.providerName],
    // A mobile provider is already named by its tag.
    ['نوع المقدّم', vm.isHomeService && vm.providerTypeLabel === MOBILE ? undefined : vm.providerTypeLabel],
  ]
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []))
}

export function serviceContent(vm: ServiceDetailViewModel, raw: ServiceDetailResponse): SectionContent {
  const { address, fullLocationText } = vm.location
  const shared = sharedContent(vm, raw, tagsOf(vm), vm.price)
  return {
    ...shared,
    // A workshop is found by its street, so the location card says it after the town.
    place:
      shared.place && address
        ? { ...shared.place, text: normalizeArabicIndicDigits(`${fullLocationText} - ${address}`) }
        : shared.place,
    section: SERVICE_SECTION.section,
    subject: SERVICE_SECTION.subject,
    entityType: 'CAR_SERVICE',
    route: `/services/${vm.id}`,
    browseRoute: SERVICE_SECTION.browseRoute,
    category: 'services',
    requestLabel: null,
    facts: [],
    specsTitle: 'تفاصيل الخدمة',
    specs: detailsOf(vm),
    rental: null,
    wanted: [],
    contract: null,
    features: { title: 'التخصصات', unit: 'تخصصات', items: vm.specializations },
    schedule: vm.workingHours,
    website: vm.website ?? null,
    reportModel: 'carService',
    safety: {
      buyer: { title: SERVICE_CUSTOMER_SAFETY_TIPS_TITLE, tips: SERVICE_CUSTOMER_SAFETY_TIPS },
      owner: { title: SERVICE_PROVIDER_SAFETY_TIPS_TITLE, tips: SERVICE_PROVIDER_SAFETY_TIPS },
    },
  }
}
