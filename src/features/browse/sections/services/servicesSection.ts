import { navigateToServiceForm } from '../../../../components/ui/DraftResumePrompt'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import type { BrowseSection } from '../../model/section'
import { useServiceOptions } from './servicesOptions'
import { readServicesRoute, servicesRequest } from './servicesRequest'

export const SERVICES: BrowseSection = {
  id: 'services',
  headline: ['سيارتك تستاهل', 'أحسن خدمة'],
  typing: ['تبغى سطحة الحين؟', 'ورشة سمكرة ودهان قريبة منك', 'غسيل سيارات لحد بيتك'],
  countWords: ['خدمة واحدة', 'خدمتين', SECTION_NAMES.services, 'خدمة'],
  emptyTitle: 'ما حصّلنا خدمات تطابق بحثك',
  circles: {
    options: [
      { key: 'provider', value: 'WORKSHOP', label: 'ورشة / كراج', icon: 'garage' },
      { key: 'provider', value: 'INDIVIDUAL', label: 'فني مستقل', icon: 'account-wrench' },
      { key: 'provider', value: 'MOBILE', label: 'متنقلة', icon: 'truck-fast' },
      { key: 'provider', value: 'COMPANY', label: 'مركز معتمد', icon: 'store' },
    ],
  },
  visual: [
    { key: 'serviceType', title: 'الخدمة', look: 'icon' },
    { key: 'specialties', look: 'name', limit: 12 },
  ],
  pills: ['serviceType', 'specialties', 'governorate', 'openNow', 'comesToYou'],
  sheet: {
    main: [
      { kind: 'chips', key: 'provider' },
      { kind: 'pick', key: 'serviceType' },
      { kind: 'pick', key: 'specialties' },
      { kind: 'near', key: 'nearMe' },
      { kind: 'switch', key: 'openNow' },
      { kind: 'switch', key: 'comesToYou', note: 'تجيك لين مكانك' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
    ],
    more: [],
  },
  hasNearMe: true,
  useOptions: useServiceOptions,
  readRoute: readServicesRoute,
  request: servicesRequest,
  addListing: () => navigateToServiceForm(),
  banner: {
    title: 'عندك ورشة؟',
    text: 'خلّ الطلبات توصلك',
    action: 'سجّل ورشتك',
    scene: require('../../../../../assets/images/browse/banner-services.webp'),
    rise: require('../../../../../assets/images/browse/banner-services-top.webp'),
  },
}
