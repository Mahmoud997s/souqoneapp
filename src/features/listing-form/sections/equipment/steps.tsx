import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { CONTACT_CARD, locationCard, photosStep, rentPriceFields, SALE_PRICE_FIELDS } from '../../form/commonBlocks'
import { useFormValue } from '../../form/context'
import { LockedDealType } from '../../form/LockedDealType'
import { PhotosField, type PhotoTip } from '../../form/PhotosField'
import type { Card, FormStep, FormValues } from '../../form/types'
import { MakeField, makeRows } from './MakeField'
import * as choices from './options'
import { priceSummary, specsSummary, typeSummary } from './summaries'
import { equipmentValues, isRental, isSale, isWanted } from './values'

const { title, description, make, model, capacity, power, weight } = FORM_CONTRACT.equipment.fields
const isLocked = (v: FormValues) => Boolean(equipmentValues(v).isDealTypeLocked)

const typeStep: FormStep = {
  name: 'النوع',
  title: 'النوع والوصف',
  icon: 'tag',
  sectionIcon: 'doc',
  summary: typeSummary,
  headline: () => ({ title: 'خلنا نبدأ بالمعدة', sub: 'نوع الإعلان وفئة المعدة' }),
  blocks: [
    { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options: choices.DEAL_CHOICES, when: (v) => !isLocked(v) },
    { kind: 'own', names: [], render: () => <LockedDealType options={choices.DEAL_CHOICES} />, when: isLocked },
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
      fields: [
        { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: 'مثال: حفار كوماتسو PC200', maxLength: title.maxLength!, review: { label: 'العنوان', isWide: true } },
        { kind: 'text', name: 'description', label: 'الوصف', placeholder: 'سجل الصيانة، شروط التأجير، ساعات التشغيل', maxLength: description.maxLength!, multiline: true },
      ],
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'crane', label: 'المعدة كاملة' },
  { icon: 'wheel', label: 'من الجنب' },
  { icon: 'seat', label: 'الكابينة' },
  { icon: 'clock', label: 'عداد الساعات' },
]

function EquipmentPhotos() {
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  return (
    <PhotosField max={MAX_IMAGES_BY_SECTION.equipment} art={choices.EQUIPMENT_ART} emptyTitle="أضف صور المعدة" isOptional={isOptional} tips={PHOTO_TIPS} />
  )
}

const equipmentPhotos = photosStep(() => <EquipmentPhotos />)

const specCards: Card[] = [
  {
    kind: 'card',
    id: 'maker',
    icon: 'crane',
    title: 'الصنع',
    fields: [
      { kind: 'own', names: ['make'], render: () => <MakeField />, rows: makeRows },
      { kind: 'text', name: 'make', label: 'اسم الماركة', placeholder: 'اكتب اسم الماركة', maxLength: make.maxLength!, when: (v) => Boolean(equipmentValues(v).isOtherMake), isLeftOutOfReview: true },
      { kind: 'text', name: 'model', label: 'الموديل / الطراز', placeholder: 'مثال: PC200-8', maxLength: model.maxLength!, review: { label: 'الموديل' } },
      { kind: 'years', name: 'year', label: 'سنة الصنع', minYear: MIN_LISTING_YEAR_BY_SECTION.equipment, review: { label: 'السنة' } },
      { kind: 'number', name: 'hoursUsed', label: 'ساعات التشغيل', unit: 'ساعة', isGrouped: true, placeholder: '4500', maxLength: 6, review: { unit: '' } },
    ],
  },
  {
    kind: 'card',
    id: 'condition',
    icon: 'gauge',
    title: 'الحالة',
    note: (v) => (isWanted(v) ? 'اختياري' : 'مطلوب'),
    fields: [{ kind: 'pills', name: 'condition', label: 'الحالة', options: choices.CONDITION_CHOICES, unlabeled: true }],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'spark',
    title: 'مقاييس وميزات',
    note: (v) => {
      const count = equipmentValues(v).features?.length ?? 0
      return count > 0 ? countAr(count, COUNT_WORDS.feature) : 'اختياري'
    },
    folded: true,
    fields: [
      { kind: 'text', name: 'capacity', label: 'سعة الحفر / الحمولة', placeholder: 'مثال: 1.2 م³ أو 25 طن', maxLength: capacity.maxLength!, review: { label: 'السعة' } },
      { kind: 'text', name: 'power', label: 'القوة الحصانية', placeholder: '160 HP', maxLength: power.maxLength!, half: true, review: { label: 'القوة' } },
      { kind: 'text', name: 'weight', label: 'الوزن التشغيلي', placeholder: '21,500 كجم', maxLength: weight.maxLength!, half: true, review: { label: 'الوزن' } },
      { kind: 'chips', name: 'features', label: 'الميزات', options: choices.FEATURE_CHOICES, addPlaceholder: 'ميزة ثانية؟ اكتبها' },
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

const priceStep: FormStep = {
  name: 'السعر',
  title: 'السعر والموقع',
  icon: 'coin',
  summary: priceSummary,
  headline: (v) => {
    if (isWanted(v)) return { title: 'ميزانيتك ومكانك', sub: 'يشوفها البائعين ويراسلونك' }
    const title = isRental(v) ? 'أسعار الإيجار ومكانك' : 'حدد سعرك ومكانك'
    return { title, sub: 'السعر يظهر بالخط الكبير على إعلانك' }
  },
  blocks: [
    { kind: 'card', id: 'price', icon: 'coin', title: 'سعر البيع', when: isSale, fields: SALE_PRICE_FIELDS },
    {
      kind: 'card',
      id: 'rent',
      icon: 'coin',
      title: 'أجور الإيجار',
      note: 'واحد على الأقل',
      when: isRental,
      fields: rentPriceFields('الأجر اليومي', 'الأجر الشهري'),
    },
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
        { kind: 'segmented', name: 'rentalDuration', label: 'مدة العمل', options: choices.DURATION_CHOICES, note: 'اختياري', review: { isWide: true } },
      ],
    },
    locationCard('موقع المعدة على الخريطة', [
      { kind: 'text', name: 'siteDetails', label: 'تفاصيل الموقع (اختياري)', placeholder: 'مثال: المنطقة الصناعية، بوابة 3', maxLength: 200, review: { label: 'تفاصيل الموقع', isWide: true } },
    ]),
    CONTACT_CARD,
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const EQUIPMENT_STEPS: readonly FormStep[] = [typeStep, equipmentPhotos, specsStep, priceStep]
