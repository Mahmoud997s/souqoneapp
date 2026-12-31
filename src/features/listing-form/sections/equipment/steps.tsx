import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { locationCard, photosStep, RENT_PRICE_FIELDS, SALE_PRICE_FIELDS, WHATSAPP_BLOCK } from '../../form/commonBlocks'
import { useFormValue } from '../../form/context'
import { LockedDealType } from '../../form/LockedDealType'
import { PhotosField } from '../../form/PhotosField'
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
  icon: 'pricetag-outline',
  summary: typeSummary,
  headline: () => ({ title: 'خلنا نبدأ بالمعدة', sub: 'نوع الإعلان وفئة المعدة' }),
  blocks: [
    { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options: choices.DEAL_CHOICES, when: (v) => !isLocked(v) },
    { kind: 'own', names: [], render: () => <LockedDealType options={choices.DEAL_CHOICES} />, when: isLocked },
    {
      kind: 'card',
      id: 'category',
      icon: 'construct-outline',
      title: 'فئة المعدة',
      fields: [{ kind: 'tiles', name: 'equipmentType', label: 'الفئة', options: choices.CATEGORY_CHOICES, columns: 3 }],
    },
    {
      kind: 'card',
      id: 'about',
      icon: 'document-text-outline',
      title: 'عرّف بالمعدة',
      fields: [
        { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: 'مثال: حفار كوماتسو PC200', maxLength: title.maxLength! },
        { kind: 'text', name: 'description', label: 'الوصف', placeholder: 'سجل الصيانة، شروط التأجير، ساعات التشغيل', maxLength: description.maxLength!, multiline: true },
      ],
    },
  ],
}

function EquipmentPhotos() {
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  return (
    <PhotosField max={MAX_IMAGES_BY_SECTION.equipment} art={choices.EQUIPMENT_ART} emptyTitle="أضف صور المعدة" isOptional={isOptional} />
  )
}

const equipmentPhotos = photosStep(() => <EquipmentPhotos />)

const specCards: Card[] = [
  {
    kind: 'card',
    id: 'maker',
    icon: 'construct-outline',
    title: 'الصنع',
    fields: [
      { kind: 'own', names: ['make'], render: () => <MakeField />, rows: makeRows },
      { kind: 'text', name: 'make', label: 'اسم الماركة', placeholder: 'اكتب اسم الماركة', maxLength: make.maxLength!, when: (v) => Boolean(equipmentValues(v).isOtherMake), isLeftOutOfReview: true },
      { kind: 'text', name: 'model', label: 'الموديل / الطراز', placeholder: 'مثال: PC200-8', maxLength: model.maxLength! },
      { kind: 'years', name: 'year', label: 'سنة الصنع', minYear: MIN_LISTING_YEAR_BY_SECTION.equipment },
      { kind: 'number', name: 'hoursUsed', label: 'ساعات التشغيل', unit: 'ساعة', isGrouped: true, placeholder: '4500', maxLength: 6 },
    ],
  },
  {
    kind: 'card',
    id: 'condition',
    icon: 'speedometer-outline',
    title: 'الحالة',
    note: (v) => (isWanted(v) ? 'اختياري' : ''),
    fields: [{ kind: 'tiles', name: 'condition', label: 'حالة المعدة', options: choices.CONDITION_CHOICES, columns: 3 }],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'sparkles-outline',
    title: 'مقاييس وميزات',
    note: 'اختياري',
    folded: true,
    fields: [
      { kind: 'text', name: 'capacity', label: 'سعة الحفر / الحمولة', placeholder: 'مثال: 1.2 م³ أو 25 طن', maxLength: capacity.maxLength! },
      { kind: 'text', name: 'power', label: 'القوة الحصانية', placeholder: '160 HP', maxLength: power.maxLength! },
      { kind: 'text', name: 'weight', label: 'الوزن التشغيلي', placeholder: '21,500 كجم', maxLength: weight.maxLength! },
      { kind: 'chips', name: 'features', label: 'الميزات', options: choices.FEATURE_CHOICES, addPlaceholder: 'ميزة ثانية؟ اكتبها' },
    ],
  },
]

const specsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات',
  icon: 'speedometer-outline',
  summary: specsSummary,
  headline: () => ({ title: 'مواصفات المعدة', sub: 'الماركة والسنة وساعات التشغيل أهم شي' }),
  blocks: specCards,
}

const priceStep: FormStep = {
  name: 'السعر',
  title: 'السعر والموقع',
  icon: 'cash-outline',
  summary: priceSummary,
  headline: (v) => {
    if (isRental(v)) return { title: 'أسعار الإيجار', sub: 'سعر استرشادي يشوفه المستأجر' }
    if (isWanted(v)) return { title: 'ميزانيتك', sub: 'تساعد أصحاب المعدات يعرضون المناسب' }
    return { title: 'حدد سعر البيع', sub: 'السعر يظهر بالخط الكبير على إعلانك' }
  },
  blocks: [
    { kind: 'card', id: 'price', icon: 'cash-outline', title: 'سعر البيع', when: isSale, fields: SALE_PRICE_FIELDS },
    {
      kind: 'card',
      id: 'rent',
      icon: 'cash-outline',
      title: 'أجور الإيجار',
      note: 'واحد على الأقل',
      when: isRental,
      fields: [
        ...RENT_PRICE_FIELDS,
        { kind: 'switch', name: 'withOperator', label: 'مع مشغل / سائق معتمد', hint: 'الإيجار يشمل مشغل للمعدة', icon: 'person-outline' },
        { kind: 'switch', name: 'deliveryAvailable', label: 'النقل والتوصيل متوفر', hint: 'توصيل المعدة لموقع العمل', icon: 'car-outline' },
      ],
    },
    {
      kind: 'card',
      id: 'budget',
      icon: 'cash-outline',
      title: 'الميزانية والكمية',
      when: isWanted,
      fields: [
        { kind: 'number', name: 'budgetMin', label: 'من', unit: 'ر.ع', placeholder: '0', maxLength: 7, decimal: true, note: 'اختياري' },
        { kind: 'number', name: 'budgetMax', label: 'إلى', unit: 'ر.ع', placeholder: '0', maxLength: 7, decimal: true },
        { kind: 'counter', name: 'quantity', label: 'العدد المطلوب', min: 1, start: 1 },
        { kind: 'segmented', name: 'rentalDuration', label: 'مدة العمل', options: choices.DURATION_CHOICES, note: 'اختياري' },
      ],
    },
    locationCard('موقع المعدة على الخريطة', [
      { kind: 'text', name: 'siteDetails', label: 'تفاصيل الموقع', note: 'اختياري', placeholder: 'مثال: المنطقة الصناعية، بوابة 3', maxLength: 200 },
    ]),
    WHATSAPP_BLOCK,
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const EQUIPMENT_STEPS: readonly FormStep[] = [typeStep, equipmentPhotos, specsStep, priceStep]
