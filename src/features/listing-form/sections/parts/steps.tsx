import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { aboutFields, CONTACT_CARD, dealTypeBlocks, locationCard, photosStep, priceAndPlaceStep, SALE_PRICE_FIELDS } from '../../form/commonBlocks'
import { isWanted } from '../../form/deal'
import { DealPhotosField, type PhotoTip } from '../../form/PhotosField'
import type { FormStep } from '../../form/types'
import { CompatibilityField, fitRows } from './CompatibilityField'
import * as choices from './options'
import { detailsSummary, fitSummary, priceSummary, typeSummary } from './summaries'
import { partValues } from './values'
import { YearRangeField, yearRows } from './YearRangeField'

const { partNumber } = FORM_CONTRACT.parts.fields

const typeStep: FormStep = {
  name: 'التصنيف',
  title: 'البيانات والتصنيف',
  icon: 'tag',
  sectionIcon: 'doc',
  summary: typeSummary,
  headline: () => ({ title: 'وش القطعة؟', sub: 'نوع الإعلان وفئة القطعة' }),
  blocks: [
    ...dealTypeBlocks(choices.DEAL_CHOICES),
    {
      kind: 'card',
      id: 'category',
      icon: 'cog',
      title: 'فئة القطعة',
      note: 'مطلوب',
      fields: [{ kind: 'tiles', name: 'partCategory', label: 'الفئة', options: choices.CATEGORY_CHOICES, columns: 3, isCategory: true, unlabeled: true }],
    },
    {
      kind: 'card',
      id: 'state',
      icon: 'tag',
      title: 'الحالة والأصالة',
      fields: [
        { kind: 'segmented', name: 'condition', label: 'حالة القطعة', options: choices.CONDITION_CHOICES },
        { kind: 'segmented', name: 'isOriginal', label: 'أصالة القطعة', options: choices.ORIGIN_CHOICES },
      ],
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'image', label: 'القطعة كاملة' },
  { icon: 'search', label: 'رقم القطعة' },
  { icon: 'alert', label: 'أي عيب' },
  { icon: 'cog', label: 'التوصيلات' },
]

const partPhotos = photosStep(() => (
  <DealPhotosField max={MAX_IMAGES_BY_SECTION.parts} art={choices.PART_ART} emptyTitle="أضف صور القطعة" tips={PHOTO_TIPS} />
))

const detailsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات والضمان',
  icon: 'cog',
  summary: detailsSummary,
  headline: () => ({ title: 'تفاصيل القطعة', sub: 'رقم القطعة يسهّل على المشتري يتأكد' }),
  blocks: [
    {
      kind: 'card',
      id: 'about',
      icon: 'doc',
      title: 'عرّف بالقطعة',
      fields: [
        ...aboutFields(FORM_CONTRACT.parts.fields, { title: 'مثال: مكينة كامري 2020 أصلية', description: 'حالة القطعة وتوافقها وأي ملاحظات' }, true),
        { kind: 'text', name: 'partNumber', label: 'رقم القطعة (اختياري)', placeholder: 'مثال: 04465-33320', maxLength: partNumber.maxLength!, isCode: true, review: { label: 'رقم القطعة' } },
      ],
    },
    {
      kind: 'card',
      id: 'stock',
      icon: 'cog',
      title: 'الكمية والضمان',
      note: 'اختياري',
      fields: [
        { kind: 'pills', name: 'quantity', label: 'الكمية المتوفرة', options: choices.QUANTITY_CHOICES },
        { kind: 'switch', name: 'hasWarranty', label: 'القطعة تشمل ضمان', hint: 'الضمان يزيد ثقة المشتري', icon: 'lock', review: { label: 'الضمان', on: '', off: 'بدون ضمان' } },
        { kind: 'pills', name: 'warrantyDuration', label: 'مدة الضمان', options: choices.WARRANTY_CHOICES, when: (v) => Boolean(partValues(v).hasWarranty), review: { label: 'الضمان' } },
      ],
    },
  ],
}

const fitStep: FormStep = {
  name: 'التوافق',
  title: 'توافق المركبات',
  icon: 'car',
  summary: fitSummary,
  headline: () => ({ title: 'تركب على أي سيارة؟', sub: 'كل الحقول هنا اختيارية، وتساعد المشتري يلقاها' }),
  blocks: [
    {
      kind: 'card',
      id: 'fit',
      icon: 'car',
      title: 'المركبات المتوافقة',
      fields: [{ kind: 'own', names: ['compatibleVehicleTypes', 'compatibleMakes', 'compatibleModels'], render: () => <CompatibilityField />, rows: fitRows }],
    },
    {
      kind: 'card',
      id: 'years',
      icon: 'cal',
      title: 'سنوات الصنع',
      fields: [{ kind: 'own', names: ['yearFrom', 'yearTo'], render: () => <YearRangeField minYear={MIN_LISTING_YEAR_BY_SECTION.parts} />, rows: yearRows }],
    },
  ],
}

const priceStep = priceAndPlaceStep(priceSummary, [
  {
    kind: 'card',
    id: 'price',
    icon: 'coin',
    title: (v) => (isWanted(v) ? 'الميزانية المتوقعة' : 'السعر المطلوب'),
    fields: SALE_PRICE_FIELDS,
  },
  locationCard('موقع القطعة على الخريطة'),
  CONTACT_CARD,
])

/** The steps that fill the ad; the review is drawn after them. */
export const PART_STEPS: readonly FormStep[] = [typeStep, partPhotos, detailsStep, fitStep, priceStep]
