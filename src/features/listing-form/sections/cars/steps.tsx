import { FORM_CONTRACT } from '../../contract/validateValues'
import { useFormValue } from '../../form/context'
import { CONTACT_CARD, locationCard, photosStep, RENT_PRICE_FIELDS, SALE_PRICE_FIELDS } from '../../form/commonBlocks'
import { PhotosField, type PhotoTip } from '../../form/PhotosField'
import type { Card, FormStep, FormValues } from '../../form/types'
import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import type { CarFormData } from '../../../../types/carForm.types'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { CatalogField } from './CatalogField'
import * as choices from './options'
import { priceSummary, specsSummary, typeSummary, vehicleRows } from './summaries'
import { carValues, hasMileage, isForSaleOrWanted, isRental, isWanted } from './values'

const { title, description } = FORM_CONTRACT.cars.fields

const typeStep: FormStep = {
  name: 'النوع',
  title: 'النوع والوصف',
  icon: 'tag',
  sectionIcon: 'doc',
  summary: typeSummary,
  headline: () => ({ title: 'خلنا نبدأ بسيارتك', sub: 'نوع الإعلان، وعنوان ووصف واضحين' }),
  blocks: [
    { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options: choices.DEAL_CHOICES },
    {
      kind: 'card',
      id: 'about',
      icon: 'doc',
      title: 'عرّف بسيارتك',
      fields: [
        { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: 'مثال: تويوتا لاند كروزر 2022 خليجي', maxLength: title.maxLength!, review: { label: 'العنوان' } },
        { kind: 'text', name: 'description', label: 'الوصف', placeholder: 'الحالة، الصيانة، الحوادث، أي شي يهم المشتري', maxLength: description.maxLength!, multiline: true },
      ],
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'car', label: 'من قدّام' },
  { icon: 'wheel', label: 'من الجنب' },
  { icon: 'seat', label: 'الداخلية' },
  { icon: 'gauge', label: 'العداد' },
]

function CarPhotos() {
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  return <PhotosField max={MAX_IMAGES_BY_SECTION.cars} art={CAR_BODY_IMAGES.SUV} emptyTitle="أضف صور سيارتك" isOptional={isOptional} tips={PHOTO_TIPS} />
}

const carPhotos = photosStep(() => <CarPhotos />)

const specCards: Card[] = [
  {
    kind: 'card',
    id: 'car',
    icon: 'car',
    title: 'السيارة',
    fields: [
      { kind: 'own', names: ['brandId', 'carModelId'], render: () => <CatalogField />, rows: vehicleRows },
      { kind: 'years', name: 'year', label: 'سنة الصنع', minYear: MIN_LISTING_YEAR_BY_SECTION.cars },
      { kind: 'segmented', name: 'condition', label: 'الحالة', options: choices.CONDITION_CHOICES, when: (v) => !isWanted(v) },
      { kind: 'number', name: 'mileage', label: 'الممشى', unit: 'كم', isGrouped: true, placeholder: 'مثال: 48000', maxLength: 7, when: hasMileage },
    ],
  },
  {
    kind: 'card',
    id: 'shape',
    icon: 'wheel',
    title: 'شكل السيارة',
    note: (v) => (isWanted(v) ? 'اختياري' : 'مطلوب'),
    fields: [{ kind: 'tiles', name: 'bodyType', label: 'الشكل', options: choices.BODY_CHOICES, columns: 3, unlabeled: true }],
  },
  {
    kind: 'card',
    id: 'engine',
    icon: 'gear',
    title: 'المحرك والحركة',
    fields: [
      { kind: 'tiles', name: 'fuelType', label: 'نوع الوقود', options: choices.FUEL_CHOICES, columns: 4, review: { label: 'الوقود' } },
      { kind: 'segmented', name: 'transmission', label: 'ناقل الحركة', options: choices.TRANSMISSION_CHOICES },
      { kind: 'segmented', name: 'driveType', label: 'نظام الدفع', options: choices.DRIVE_CHOICES, review: { label: 'الدفع' } },
    ],
  },
  {
    kind: 'card',
    id: 'colors',
    icon: 'drop',
    title: 'الألوان',
    fields: [
      { kind: 'swatches', name: 'exteriorColor', label: 'اللون الخارجي', options: choices.COMMON_COLOR_CHOICES, more: choices.ALL_COLOR_CHOICES, review: { label: 'اللون' } },
      { kind: 'swatches', name: 'interior', label: 'اللون الداخلي', options: choices.COMMON_COLOR_CHOICES, more: choices.ALL_COLOR_CHOICES, note: 'اختياري', ruled: true, review: { label: 'اللون', prefix: 'داخلي ' } },
    ],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'spark',
    title: 'تفاصيل ومميزات',
    note: (v) => {
      const count = carValues(v).features?.length ?? 0
      return count > 0 ? countAr(count, COUNT_WORDS.feature) : 'اختياري'
    },
    folded: true,
    fields: [
      { kind: 'number', name: 'engineSize', label: 'سعة المحرك', unit: 'CC', placeholder: '3500', maxLength: 5, half: true, review: { label: 'المحرك' } },
      { kind: 'number', name: 'horsepower', label: 'الأحصنة', unit: 'حصان', placeholder: '409', maxLength: 4, half: true, review: { label: 'المحرك' } },
      { kind: 'counter', name: 'doors', label: 'الأبواب', min: 1, start: 4, half: true, review: { label: 'الأبواب والمقاعد', suffix: ' أبواب' } },
      { kind: 'counter', name: 'seats', label: 'المقاعد', min: 1, start: 5, half: true, review: { label: 'الأبواب والمقاعد', suffix: ' مقاعد' } },
      { kind: 'chips', name: 'features', label: 'المميزات', options: choices.FEATURE_CHOICES, addPlaceholder: 'ميزة ثانية؟ اكتبها' },
    ],
  },
]

const specsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات',
  icon: 'gauge',
  sectionIcon: 'car',
  summary: specsSummary,
  headline: () => ({ title: 'تفاصيل سيارتك', sub: 'كل ما كانت أوضح، كل ما لقاها المشتري أسرع' }),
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
    {
      kind: 'card',
      id: 'price',
      icon: 'coin',
      title: (v) => (isWanted(v) ? 'الميزانية المتوقعة' : 'سعر البيع'),
      when: isForSaleOrWanted,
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
      id: 'terms',
      icon: 'doc',
      title: 'شروط الإيجار',
      when: isRental,
      fields: [
        { kind: 'number', name: 'minRentalDays', label: 'أقل مدة', unit: 'يوم', placeholder: '3', maxLength: 3, half: true },
        { kind: 'number', name: 'depositAmount', label: 'التأمين المسترد', unit: 'ر.ع', placeholder: '100', maxLength: 6, decimal: true, half: true },
        { kind: 'number', name: 'kmLimitPerDay', label: 'الحد اليومي المسموح', unit: 'كم', isGrouped: true, placeholder: '250', maxLength: 5, review: { label: 'الحد اليومي' } },
        { kind: 'segmented', name: 'cancellationPolicy', label: 'سياسة الإلغاء', options: choices.CANCELLATION_CHOICES },
        { kind: 'switch', name: 'withDriver', label: 'مع سائق', hint: 'السيارة متوفرة بسائق', icon: 'wheel', ruled: true, review: { label: 'الإضافات', on: 'مع سائق', off: '' } },
        { kind: 'switch', name: 'deliveryAvailable', label: 'التوصيل متوفر', hint: 'توصيل السيارة لموقع العميل', icon: 'car', review: { label: 'الإضافات', on: 'التوصيل', off: '' } },
        { kind: 'switch', name: 'insuranceIncluded', label: 'شامل التأمين الشامل', hint: 'سعر الإيجار يشمل التأمين', icon: 'lock', review: { label: 'الإضافات', on: 'شامل التأمين', off: '' } },
      ],
    },
    locationCard('موقع السيارة على الخريطة'),
    CONTACT_CARD,
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const CAR_STEPS: readonly FormStep[] = [typeStep, carPhotos, specsStep, priceStep]
