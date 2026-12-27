import { navigateToBusForm } from '../../../../components/ui/DraftResumePrompt'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { isRental } from '../../model/filterRules'
import { priceRanges } from '../../model/ranges'
import type { BrowseSection, PriceScale } from '../../model/section'
import { dealCircles } from '../shared/dealCircles'
import { HEAVY_RENTS, YEARS } from '../shared/scales'
import { BRANDS_IN_ROW, OTHER_BRANDS, useBusOptions } from './busesOptions'
import { BUS_SORTS, busesRequest, readBusesRoute, WITH_CONTRACT } from './busesRequest'

const SALE_PRICES: PriceScale = { ranges: priceRanges([5000, 15_000, 35_000]), max: 100_000, step: 1000 }

const SORT_LABELS: Record<(typeof BUS_SORTS)[number], string> = {
  popular: 'الأكثر طلب',
  price_asc: 'السعر: الأقل للأعلى',
  price_desc: 'السعر: الأعلى للأقل',
}

export const BUSES: BrowseSection = {
  id: 'buses',
  headline: ['باص يكبّر', 'شغلك ورزقك'],
  typing: ['تبغى باص 30 راكب؟', 'باص مدارس بعقد في صحار', 'باص لرحلة العمرة'],
  countWords: ['باص واحد', 'باصين', SECTION_NAMES.buses, 'باص'],
  emptyTitle: 'ما حصّلنا باصات تطابق بحثك',
  circles: {
    key: 'deal',
    options: [
      ...dealCircles('buses'),
      { value: WITH_CONTRACT, label: 'بيع مع عقد', icon: 'file-document-check' },
    ],
  },
  visual: [
    { key: 'brand', look: 'logo', limit: BRANDS_IN_ROW, last: OTHER_BRANDS },
    { key: 'busType', look: 'photo' },
  ],
  pills: ['governorate', 'brand', 'condition', 'capacity', 'busType', 'price', 'sort'],
  sheet: {
    main: [
      { kind: 'sort' },
      { kind: 'chips', key: 'deal' },
      { kind: 'pick', key: 'brand' },
      { kind: 'chips', key: 'busType' },
      { kind: 'chips', key: 'capacity' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
      { kind: 'slider', key: 'price' },
      { kind: 'slider', key: 'year', scale: YEARS },
    ],
    more: [
      { kind: 'chips', key: 'condition' },
      { kind: 'chips', key: 'transmission' },
      { kind: 'chips', key: 'fuel' },
    ],
  },
  sorts: [{ id: 'newest', label: 'الأحدث أولاً' }, ...BUS_SORTS.map((id) => ({ id, label: SORT_LABELS[id] }))],
  priceScale: (filters) => (isRental(filters) ? HEAVY_RENTS : SALE_PRICES),
  useOptions: useBusOptions,
  readRoute: readBusesRoute,
  request: busesRequest,
  addListing: () => navigateToBusForm(),
  banner: {
    title: 'باصك واقف؟',
    text: 'بيع أو إيجار أو عقد',
    action: 'نزّل إعلانك',
    scene: require('../../../../../assets/images/browse/banner-buses.webp'),
    rise: require('../../../../../assets/images/browse/banner-buses-top.webp'),
  },
}
