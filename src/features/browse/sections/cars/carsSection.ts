import { navigateToCarForm } from '../../../../components/ui/DraftResumePrompt'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { isRental } from '../../model/filterRules'
import { priceRanges } from '../../model/ranges'
import type { BrowseSection, PriceScale } from '../../model/section'
import { dealCircles } from '../shared/dealCircles'
import { YEARS } from '../shared/scales'
import { FIRST_BRANDS, useCarOptions } from './carsOptions'
import { CAR_SORTS, carsRequest, readCarsRoute } from './carsRequest'

const SALE_PRICES: PriceScale = { ranges: priceRanges([1000, 3000, 6000, 10_000, 15_000]), max: 30_000, step: 500 }
/** By the day. */
const RENTAL_PRICES: PriceScale = { ranges: priceRanges([15, 30, 50]), max: 150, step: 5 }

const SORT_LABELS: Record<keyof typeof CAR_SORTS, string> = {
  priceLow: 'السعر: الأقل',
  priceHigh: 'السعر: الأعلى',
  yearNew: 'الأحدث سنة',
  mileageLow: 'أقل كيلومترات',
  mostSeen: 'الأكثر مشاهدة',
}

export const CARS: BrowseSection = {
  id: 'cars',
  headline: ['سيارة أحلامك', 'تتريّاك'],
  typing: ['تدوّر على كامري نظيفة؟', 'تبغى سيارة باليوم في صلالة؟', 'لاندكروزر ممشاه قليل'],
  countWords: ['سيارة واحدة', 'سيارتين', SECTION_NAMES.cars, 'سيارة'],
  emptyTitle: 'ما حصّلنا شي يطابق بحثك',
  circles: { key: 'deal', options: dealCircles('cars') },
  visual: [
    { key: 'brand', look: 'logo', limit: FIRST_BRANDS.length },
    { key: 'bodyType', look: 'photo' },
  ],
  pills: ['brand', 'condition', 'price', 'year', 'governorate', 'bodyType', 'sort'],
  sheet: {
    main: [
      { kind: 'sort' },
      { kind: 'chips', key: 'deal' },
      { kind: 'pick', key: 'brand' },
      { kind: 'pick', key: 'model' },
      { kind: 'pick', key: 'trim' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
      { kind: 'slider', key: 'price' },
      { kind: 'slider', key: 'year', scale: YEARS },
      { kind: 'slider', key: 'mileage', scale: { min: 0, max: 500_000, step: 10_000 } },
    ],
    more: [
      { kind: 'chips', key: 'condition' },
      { kind: 'chips', key: 'bodyType' },
      { kind: 'chips', key: 'transmission' },
      { kind: 'chips', key: 'fuel' },
      { kind: 'chips', key: 'drive' },
    ],
  },
  sorts: [
    { id: 'newest', label: 'الأحدث' },
    ...Object.entries(SORT_LABELS).map(([id, label]) => ({ id, label })),
  ],
  priceScale: (filters) => (isRental(filters) ? RENTAL_PRICES : SALE_PRICES),
  useOptions: useCarOptions,
  readRoute: readCarsRoute,
  request: carsRequest,
  addListing: () => navigateToCarForm(),
  banner: {
    title: 'تبيع سيارتك؟',
    text: 'إعلانك ببلاش',
    action: 'نزّل إعلانك',
    scene: require('../../../../../assets/images/browse/banner-cars.webp'),
    rise: require('../../../../../assets/images/browse/banner-cars-top.webp'),
  },
}
