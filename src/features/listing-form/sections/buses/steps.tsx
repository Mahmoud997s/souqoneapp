import { FORM_CONTRACT } from '../../contract/validateValues'
import { DateField } from '../../form/DateField'
import { CONTACT_CARD, locationCard, photosStep, RENT_PRICE_FIELDS, SALE_PRICE_FIELDS } from '../../form/commonBlocks'
import { PhotosField, type PhotoTip } from '../../form/PhotosField'
import type { Card, FormStep, FormValues } from '../../form/types'
import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { DEAL_TYPE_LOCKED_HINT } from '../../../../constants/options/dealType'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import { CUSTOM_CATALOG_ID } from '../../../../types/busForm.types'
import { MakerModelField } from './MakerModelField'
import { LockedDealType } from './LockedDealType'
import * as choices from './options'
import { locationSummary, priceSummary, specsSummary, typeSummary, vehicleRows } from './summaries'
import { busValues, hasContract, isRental, isSale, needsMileage } from './values'

const { title, description } = FORM_CONTRACT.buses.fields
const isLocked = (v: FormValues) => Boolean(busValues(v).isDealTypeLocked)

const typeStep: FormStep = {
  name: 'النوع',
  title: 'النوع والفئة',
  icon: 'tag',
  sectionIcon: 'doc',
  summary: typeSummary,
  headline: () => ({ title: 'خلنا نبدأ بالباص', sub: 'نوع الإعلان وفئة الباص' }),
  blocks: [
    { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options: choices.DEAL_CHOICES, when: (v) => !isLocked(v) },
    { kind: 'own', names: [], render: () => <LockedDealType hint={DEAL_TYPE_LOCKED_HINT} />, when: isLocked },
    {
      kind: 'card',
      id: 'contract-offer',
      when: isSale,
      fields: [{ kind: 'switch', name: 'hasContract', label: 'باص عليه عقد تشغيل', hint: 'بيع باص مع عقد تشغيل ساري', icon: 'doc', review: { label: 'نوع الإعلان', on: 'مع عقد', off: '', joiner: ' ' } }],
    },
    {
      kind: 'card',
      id: 'kind',
      icon: 'bus',
      title: 'فئة الباص',
      note: 'مطلوب',
      fields: [{ kind: 'tiles', name: 'busType', label: 'الفئة', options: choices.TYPE_CHOICES, columns: 3, unlabeled: true }],
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'bus', label: 'من قدّام' },
  { icon: 'wheel', label: 'من الجنب' },
  { icon: 'seat', label: 'المقاعد' },
  { icon: 'gauge', label: 'العداد' },
]

const busPhotos = photosStep(() => (
  <PhotosField max={MAX_IMAGES_BY_SECTION.buses} art={choices.BUS_ART} emptyTitle="أضف صور الباص" isOptional={false} tips={PHOTO_TIPS} />
))

const specCards: Card[] = [
  {
    kind: 'card',
    id: 'about',
    icon: 'doc',
    title: 'عرّف بالباص',
    fields: [
      { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: 'مثال: تويوتا كوستر 30 راكب', maxLength: title.maxLength!, review: { label: 'العنوان', isWide: true } },
      { kind: 'text', name: 'description', label: 'الوصف', placeholder: 'حالة المحرك، التكييف، الفحص الدوري', maxLength: description.maxLength!, multiline: true },
    ],
  },
  {
    kind: 'card',
    id: 'maker',
    icon: 'bus',
    title: 'الماركة والموديل',
    fields: [
      { kind: 'own', names: ['make', 'model'], render: () => <MakerModelField />, rows: vehicleRows },
      { kind: 'text', name: 'make', label: 'اسم الماركة', placeholder: 'اكتب اسم الماركة', maxLength: 50, when: (v) => busValues(v).manufacturerId === CUSTOM_CATALOG_ID, isLeftOutOfReview: true },
      { kind: 'text', name: 'model', label: 'اسم الموديل', placeholder: 'اكتب اسم الموديل', maxLength: 50, when: (v) => busValues(v).modelId === CUSTOM_CATALOG_ID, isLeftOutOfReview: true },
    ],
  },
  {
    kind: 'card',
    id: 'specs',
    icon: 'gauge',
    title: 'المواصفات',
    fields: [
      { kind: 'years', name: 'year', label: 'سنة الصنع', minYear: MIN_LISTING_YEAR_BY_SECTION.buses, review: { label: 'السنة' } },
      { kind: 'number', name: 'capacity', label: 'عدد المقاعد', unit: 'مقعد', placeholder: '30', maxLength: 3, half: true, review: { label: 'المقاعد' } },
      { kind: 'number', name: 'mileage', label: 'الممشى', unit: 'كم', isGrouped: true, placeholder: '120000', maxLength: 7, half: true, when: needsMileage },
      { kind: 'segmented', name: 'condition', label: 'الحالة', options: choices.CONDITION_CHOICES },
      { kind: 'segmented', name: 'transmission', label: 'ناقل الحركة', options: choices.TRANSMISSION_CHOICES, review: { label: 'الحركة والوقود' } },
      { kind: 'tiles', name: 'fuelType', label: 'نوع الوقود', options: choices.FUEL_CHOICES, columns: 4, review: { label: 'الحركة والوقود' } },
    ],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'spark',
    title: 'تجهيزات ورقم اللوحة',
    note: (v) => {
      const count = busValues(v).features?.length ?? 0
      return count > 0 ? countAr(count, COUNT_WORDS.fitting) : 'اختياري'
    },
    folded: true,
    fields: [
      { kind: 'chips', name: 'features', label: 'التجهيزات', options: choices.FEATURE_CHOICES, addPlaceholder: 'تجهيز ثاني؟ اكتبه' },
      { kind: 'text', name: 'plateNumber', label: 'رقم اللوحة (اختياري)', placeholder: 'مثال: 1234 أ ب', maxLength: 20, isLeftOutOfReview: true },
    ],
  },
]

const specsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات',
  icon: 'gauge',
  sectionIcon: 'bus',
  summary: specsSummary,
  headline: () => ({ title: 'تفاصيل الباص', sub: 'المشتري يدوّر بالماركة والسعة والسنة' }),
  blocks: specCards,
}

const priceStep: FormStep = {
  name: 'السعر',
  title: 'السعر والعقد',
  icon: 'coin',
  summary: priceSummary,
  headline: (v) => {
    if (isRental(v)) return { title: 'أسعار الإيجار', sub: 'سعر استرشادي يشوفه المستأجر' }
    const title = hasContract(v) ? 'سعر البيع والعقد' : 'حدد سعر البيع'
    return { title, sub: 'السعر يظهر بالخط الكبير على إعلانك' }
  },
  blocks: [
    {
      kind: 'card',
      id: 'price',
      icon: 'coin',
      title: (v) => (hasContract(v) ? 'سعر البيع الإجمالي' : 'سعر البيع'),
      when: isSale,
      fields: SALE_PRICE_FIELDS,
    },
    {
      kind: 'card',
      id: 'rent',
      icon: 'coin',
      title: 'الإيجار',
      note: 'واحد على الأقل',
      when: isRental,
      fields: RENT_PRICE_FIELDS,
    },
    {
      kind: 'card',
      id: 'driver',
      when: isRental,
      fields: [{ kind: 'switch', name: 'withDriver', label: 'شامل السائق', hint: 'الإيجار يشمل سائق للباص', icon: 'wheel', review: { label: 'السائق', on: 'شامل', off: 'بدون', isWide: true } }],
    },
    {
      kind: 'card',
      id: 'contract',
      icon: 'doc',
      title: 'عقد التشغيل',
      when: hasContract,
      fields: [
        { kind: 'pills', name: 'contractType', label: 'نوع العقد', options: choices.CONTRACT_CHOICES },
        { kind: 'text', name: 'contractClient', label: 'الجهة المتعاقد معها', placeholder: 'مثال: مدرسة الشروق', maxLength: 100, review: { label: 'الجهة' } },
        { kind: 'number', name: 'contractMonthly', label: 'الدخل الشهري', unit: 'ر.ع', placeholder: '450', maxLength: 7, decimal: true, half: true },
        { kind: 'number', name: 'contractDuration', label: 'المتبقي من العقد', unit: 'شهر', placeholder: '12', maxLength: 4, half: true, review: { label: 'المتبقي' } },
        {
          kind: 'own',
          names: ['contractExpiry'],
          render: () => <DateField name="contractExpiry" label="تاريخ انتهاء العقد (اختياري)" placeholder="اختر التاريخ" />,
          rows: (v) => [{ label: 'ينتهي', value: busValues(v).contractExpiry ?? '', isWide: true }],
        },
      ],
    },
  ],
}

const locationStep: FormStep = {
  name: 'الموقع',
  title: 'الموقع',
  icon: 'pin',
  summary: locationSummary,
  headline: () => ({ title: 'وين الباص؟', sub: 'تظهر في نتائج البحث القريبة' }),
  blocks: [
    locationCard('موقع الباص على الخريطة'),
    CONTACT_CARD,
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const BUS_STEPS: readonly FormStep[] = [typeStep, busPhotos, specsStep, priceStep, locationStep]
