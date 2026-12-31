import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { aboutFields, CONTACT_CARD, dealTypeBlocks, featuresNote, locationCard, photosStep, requiredUnlessWanted, priceAndPlaceStep, rentCard, rentPriceFields, SALE_PRICE_FIELDS } from '../../form/commonBlocks'
import { isRental, isSale, isWanted } from '../../form/deal'
import { DealPhotosField, type PhotoTip } from '../../form/PhotosField'
import type { Card, FormStep } from '../../form/types'
import { MakeField, makeRows } from './MakeField'
import * as choices from './options'
import { priceSummary, specsSummary, typeSummary } from './summaries'
import { equipmentValues } from './values'

const { make, model, capacity, power, weight, siteDetails, features } = FORM_CONTRACT.equipment.fields

const typeStep: FormStep = {
  name: 'النوع',
  title: 'النوع والوصف',
  icon: 'tag',
  sectionIcon: 'doc',
  summary: typeSummary,
  headline: () => ({ title: 'خلنا نبدأ بالمعدة', sub: 'نوع الإعلان وفئة المعدة' }),
  blocks: [
    ...dealTypeBlocks(choices.DEAL_CHOICES),
    {
      kind: 'card',
      id: 'category',
      icon: 'crane',
      title: 'فئة المعدة',
      note: 'مطلوب',
      fields: [{ kind: 'tiles', name: 'equipmentType', label: 'الفئة', options: choices.CATEGORY_CHOICES, columns: 3, unlabeled: true }],
    },
    {
      kind: 'card',
      id: 'about',
      icon: 'doc',
      title: 'عرّف بالمعدة',
      fields: aboutFields(
        FORM_CONTRACT.equipment.fields,
        { title: 'مثال: حفار كوماتسو PC200', description: 'سجل الصيانة، شروط التأجير، ساعات التشغيل' },
        true,
      ),
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'crane', label: 'المعدة كاملة' },
  { icon: 'wheel', label: 'من الجنب' },
  { icon: 'seat', label: 'الكابينة' },
  { icon: 'clock', label: 'عداد الساعات' },
]

const equipmentPhotos = photosStep(() => (
  <DealPhotosField max={MAX_IMAGES_BY_SECTION.equipment} art={choices.EQUIPMENT_ART} emptyTitle="أضف صور المعدة" tips={PHOTO_TIPS} />
))

const specCards: Card[] = [
  {
    kind: 'card',
    id: 'maker',
    icon: 'crane',
    title: 'الصنع',
    fields: [
      { kind: 'own', names: ['make'], render: () => <MakeField />, rows: makeRows },
      { kind: 'text', name: 'make', label: 'اسم الماركة', placeholder: 'اكتب اسم الماركة', maxLength: make.maxLength!, hideCount: true, when: (v) => Boolean(equipmentValues(v).isOtherMake), isLeftOutOfReview: true },
      { kind: 'text', name: 'model', label: 'الموديل / الطراز', placeholder: 'مثال: PC200-8', maxLength: model.maxLength!, hideCount: true, review: { label: 'الموديل' } },
      { kind: 'years', name: 'year', label: 'سنة الصنع', minYear: MIN_LISTING_YEAR_BY_SECTION.equipment, review: { label: 'السنة' } },
      { kind: 'number', name: 'hoursUsed', label: 'ساعات التشغيل', unit: 'ساعة', isGrouped: true, placeholder: '4500', maxLength: 6, review: { unit: '' } },
    ],
  },
  {
    kind: 'card',
    id: 'condition',
    icon: 'gauge',
    title: 'الحالة',
    note: requiredUnlessWanted,
    fields: [{ kind: 'pills', name: 'condition', label: 'الحالة', options: choices.CONDITION_CHOICES, unlabeled: true }],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'spark',
    title: 'مقاييس وميزات',
    note: featuresNote(COUNT_WORDS.feature),
    folded: true,
    fields: [
      { kind: 'text', name: 'capacity', label: 'سعة الحفر / الحمولة', placeholder: 'مثال: 1.2 م³ أو 25 طن', maxLength: capacity.maxLength!, hideCount: true, review: { label: 'السعة' } },
      { kind: 'text', name: 'power', label: 'القوة الحصانية', placeholder: '160 HP', maxLength: power.maxLength!, hideCount: true, half: true, review: { label: 'القوة' } },
      { kind: 'text', name: 'weight', label: 'الوزن التشغيلي', placeholder: '21,500 كجم', maxLength: weight.maxLength!, hideCount: true, half: true, review: { label: 'الوزن' } },
      { kind: 'chips', name: 'features', label: 'الميزات', options: choices.FEATURE_CHOICES, own: { placeholder: 'ميزة ثانية؟ اكتبها', maxLength: features.maxLength! } },
    ],
  },
]

const specsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات',
  icon: 'gauge',
  sectionIcon: 'crane',
  summary: specsSummary,
  headline: () => ({ title: 'مواصفات المعدة', sub: 'الماركة والسنة وساعات التشغيل أهم شي' }),
  blocks: specCards,
}

const priceStep = priceAndPlaceStep(priceSummary, [
    { kind: 'card', id: 'price', icon: 'coin', title: 'سعر البيع', when: isSale, fields: SALE_PRICE_FIELDS },
    rentCard(rentPriceFields('الأجر اليومي', 'الأجر الشهري'), 'أجور الإيجار'),
    {
      kind: 'card',
      id: 'extras-rented',
      when: isRental,
      fields: [
        { kind: 'switch', name: 'withOperator', label: 'مع مشغل / سائق معتمد', hint: 'الإيجار يشمل مشغل للمعدة', icon: 'person', review: { label: 'الإضافات', on: 'مع مشغل', off: '', isWide: true } },
        { kind: 'switch', name: 'deliveryAvailable', label: 'النقل والتوصيل متوفر', hint: 'توصيل المعدة لموقع العمل', icon: 'tow', review: { label: 'الإضافات', on: 'توصيل', off: '', isWide: true } },
      ],
    },
    {
      kind: 'card',
      id: 'budget',
      icon: 'coin',
      title: 'الميزانية والكمية',
      when: isWanted,
      fields: [
        { kind: 'price', name: 'budgetMin', label: 'من', caption: 'من (اختياري)', half: true, review: { label: 'الميزانية', prefix: 'من ', unit: '', empty: '' } },
        { kind: 'price', name: 'budgetMax', label: 'إلى', caption: 'إلى', half: true, review: { label: 'الميزانية', prefix: 'إلى ', joiner: ' ', empty: '' } },
        { kind: 'counter', name: 'quantity', label: 'العدد المطلوب', min: 1, start: 1, half: true, review: { label: 'العدد' } },
        { kind: 'segmented', name: 'rentalDuration', label: 'مدة العمل', options: choices.DURATION_CHOICES, review: { isWide: true } },
      ],
    },
    locationCard('موقع المعدة على الخريطة', [
      { kind: 'text', name: 'siteDetails', label: 'تفاصيل الموقع (اختياري)', placeholder: 'مثال: المنطقة الصناعية، بوابة 3', maxLength: siteDetails.maxLength!, hideCount: true, review: { label: 'تفاصيل الموقع', isWide: true } },
    ]),
    CONTACT_CARD,
])

/** The steps that fill the ad; the review is drawn after them. */
export const EQUIPMENT_STEPS: readonly FormStep[] = [typeStep, equipmentPhotos, specsStep, priceStep]
