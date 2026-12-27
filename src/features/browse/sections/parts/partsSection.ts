import { navigateToPartForm } from '../../../../components/ui/DraftResumePrompt'
import { DEAL_TYPE_LABELS } from '../../../../constants/options/dealType'
import { ALL_MAKES_ID } from '../../../../utils/partMakes'
import { priceRanges } from '../../model/ranges'
import type { BrowseSection, PriceScale } from '../../model/section'
import { BRANDS_IN_ROW, usePartOptions } from './partsOptions'
import { PART_SORTS, partsRequest, readPartsRoute } from './partsRequest'

const PRICES: PriceScale = { ranges: priceRanges([20, 50, 100, 250, 500]), max: 3000, step: 50 }

const SORT_LABELS: Record<keyof typeof PART_SORTS, string> = { priceLow: 'الأقل سعراً', priceHigh: 'الأعلى سعراً' }

export const PARTS: BrowseSection = {
  id: 'parts',
  headline: ['القطعة الصح', 'ترجّع سيارتك زينة'],
  typing: ['تدوّر على قطعة أصلية؟', 'تواير نظيفة بسعر زين', 'مكينة مستعملة للبيع'],
  countWords: ['قطعة واحدة', 'قطعتين', 'قطع', 'قطعة'],
  emptyTitle: 'ما حصّلنا قطع غيار تطابق بحثك',
  circles: {
    options: [
      { key: 'original', value: 'true', label: 'أصلي وكالة', icon: 'shield-check' },
      { key: 'original', value: 'false', label: 'تجاري معتمد', icon: 'cog' },
      { key: 'deal', value: 'WANTED', label: DEAL_TYPE_LABELS.WANTED, icon: 'magnify' },
    ],
    haveChips: true,
  },
  visual: [
    { key: 'partCategory', look: 'icon' },
    { key: 'brand', look: 'logo', limit: BRANDS_IN_ROW, last: ALL_MAKES_ID },
  ],
  pills: ['partCategory', 'brand', 'condition', 'price', 'governorate', 'sort'],
  sheet: {
    main: [
      { kind: 'sort' },
      { kind: 'chips', key: 'deal' },
      { kind: 'chips', key: 'original' },
      { kind: 'pick', key: 'partCategory' },
      { kind: 'pick', key: 'brand', title: 'الماركة المتوافقة' },
      { kind: 'text', key: 'partNumber', example: '04465-60340' },
      { kind: 'pick', key: 'governorate' },
      { kind: 'pick', key: 'wilaya' },
      { kind: 'slider', key: 'price' },
    ],
    more: [
      { kind: 'chips', key: 'condition' },
      { kind: 'chips', key: 'warranty' },
      { kind: 'chips', key: 'vehicleType' },
    ],
  },
  sorts: [
    { id: 'newest', label: 'الأحدث أولاً' },
    ...Object.entries(SORT_LABELS).map(([id, label]) => ({ id, label })),
  ],
  priceScale: () => PRICES,
  useOptions: usePartOptions,
  readRoute: readPartsRoute,
  request: partsRequest,
  addListing: () => navigateToPartForm(),
  banner: {
    title: 'قطعة زايدة؟',
    text: 'حوّلها فلوس',
    action: 'نزّل إعلانك',
    scene: require('../../../../../assets/images/browse/banner-parts.webp'),
    rise: require('../../../../../assets/images/browse/banner-parts-top.webp'),
  },
}
