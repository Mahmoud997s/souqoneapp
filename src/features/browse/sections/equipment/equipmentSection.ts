import { router } from 'expo-router'
import { navigateToEquipmentForm } from '../../../../components/ui/DraftResumePrompt'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { isRental } from '../../model/filterRules'
import { priceRanges } from '../../model/ranges'
import type { BrowseSection, PriceScale } from '../../model/section'
import { dealCircles } from '../shared/dealCircles'
import { HEAVY_RENTS, YEARS } from '../shared/scales'
import { useEquipmentOptions } from './equipmentOptions'
import { EQUIPMENT_SORTS, equipmentRequest, readEquipmentRoute } from './equipmentRequest'

const SALE_PRICES: PriceScale = { ranges: priceRanges([1000, 5000, 10_000]), max: 100_000, step: 1000 }

const SORT_LABELS: Record<(typeof EQUIPMENT_SORTS)[number], string> = {
  price_asc: 'السعر: الأقل أولاً',
  price_desc: 'السعر: الأعلى أولاً',
  year_desc: 'سنة الصنع: الأحدث',
  views_desc: 'الأكثر مشاهدة',
}

export const EQUIPMENT: BrowseSection = {
  id: 'equipment',
  headline: ['معدّة قوية..', 'ومشروعك ماشي'],
  typing: ['تحتاج حفار باليومية؟', 'رافعة شوكية للبيع', 'مولد كهرباء للإيجار'],
  countWords: ['معدة واحدة', 'معدتين', SECTION_NAMES.equipment, 'معدة'],
  emptyTitle: 'ما حصّلنا معدات تطابق بحثك',
  circles: {
    key: 'deal',
    options: dealCircles('equipment'),
    link: {
      value: 'operators',
      label: SECTION_NAMES.operators,
      icon: 'account-hard-hat',
      open: () => router.push('/equipment/operators/browse'),
    },
  },
  visual: [
    { key: 'equipmentType', title: 'النوع', look: 'photo' },
    { key: 'brand', look: 'logo' },
  ],
  pills: ['governorate', 'equipmentType', 'condition', 'price', 'year', 'hours', 'sort'],
  sheet: {
    main: [
      { kind: 'sort' },
      { kind: 'chips', key: 'deal' },
      { kind: 'pick', key: 'equipmentType' },
      { kind: 'pick', key: 'brand' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
      { kind: 'slider', key: 'price' },
      { kind: 'slider', key: 'year', scale: YEARS },
    ],
    more: [
      { kind: 'chips', key: 'condition' },
      { kind: 'chips', key: 'hours' },
    ],
  },
  sorts: [{ id: 'newest', label: 'الافتراضي' }, ...EQUIPMENT_SORTS.map((id) => ({ id, label: SORT_LABELS[id] }))],
  priceScale: (filters) => (isRental(filters) ? HEAVY_RENTS : SALE_PRICES),
  useOptions: useEquipmentOptions,
  readRoute: readEquipmentRoute,
  request: equipmentRequest,
  addListing: () => navigateToEquipmentForm(),
  banner: {
    title: 'معدتك قاعدة؟',
    text: 'أجّرها أو بيعها',
    action: 'نزّل إعلانك',
    scene: require('../../../../../assets/images/browse/banner-equipment.webp'),
    rise: require('../../../../../assets/images/browse/banner-equipment-top.webp'),
  },
}
