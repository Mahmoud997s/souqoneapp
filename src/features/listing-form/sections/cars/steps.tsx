import { LocationField, locationRows } from '../../form/LocationField'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { useFormValue } from '../../form/context'
import { PhotosField, type PhotoTip } from '../../form/PhotosField'
import type { Card, FormStep, FormValues } from '../../form/types'
import { WhatsappField, whatsappRows } from '../../form/WhatsappField'
import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import type { CarFormData } from '../../../../types/carForm.types'
import { countAr } from '../../../../utils/countAr'
import { COUNT_WORDS } from '../../../../utils/countWords'
import { CatalogField } from './CatalogField'
import * as choices from './options'
import { photosSummary, priceSummary, specsSummary, typeSummary, vehicleRows } from './summaries'
import { carValues, hasMileage, isForSaleOrWanted, isRental, isWanted } from './values'

const { title, description } = FORM_CONTRACT.cars.fields

const typeStep: FormStep = {
  name: 'النوع',
  title: 'النوع والوصف',
  icon: 'pricetag-outline',
  sectionIcon: 'document-text-outline',
  summary: typeSummary,
  headline: () => ({ title: 'خلنا نبدأ بسيارتك', sub: 'نوع الإعلان، وعنوان ووصف واضحين' }),
  blocks: [
    { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options: choices.DEAL_CHOICES },
    {
      kind: 'card',
      id: 'about',
      icon: 'document-text-outline',
      title: 'عرّف بسيارتك',
      fields: [
        { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: 'مثال: تويوتا لاند كروزر 2022 خليجي', maxLength: title.maxLength! },
        { kind: 'text', name: 'description', label: 'الوصف', placeholder: 'الحالة، الصيانة، الحوادث، أي شي يهم المشتري', maxLength: description.maxLength!, multiline: true },
      ],
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'car-outline', label: 'من قدّام' },
  { icon: 'ellipse-outline', label: 'من الجنب' },
  { icon: 'cube-outline', label: 'الداخلية' },
  { icon: 'speedometer-outline', label: 'العداد' },
]

const photosStep: FormStep = {
  name: 'الصور',
  title: 'الصور',
  icon: 'camera-outline',
  summary: photosSummary,
  isPhotos: true,
  headline: () => ({ title: 'صور واضحة تفرق', sub: 'الصورة الأولى هي اللي تظهر للناس في البحث' }),
  blocks: [{ kind: 'own', names: ['images'], render: () => <CarPhotos /> }],
}

function CarPhotos() {
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  return <PhotosField max={MAX_IMAGES_BY_SECTION.cars} art={CAR_BODY_IMAGES.SUV} emptyTitle="أضف صور سيارتك" isOptional={isOptional} tips={PHOTO_TIPS} />
}

const specCards: Card[] = [
  {
    kind: 'card',
    id: 'car',
    icon: 'car-sport-outline',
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
    icon: 'speedometer-outline',
    title: 'شكل السيارة',
    note: (v) => (isWanted(v) ? 'اختياري' : 'مطلوب'),
    fields: [{ kind: 'tiles', name: 'bodyType', label: 'الشكل', options: choices.BODY_CHOICES, columns: 3, unlabeled: true }],
  },
  {
    kind: 'card',
    id: 'engine',
    icon: 'options-outline',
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
    icon: 'water-outline',
    title: 'الألوان',
    fields: [
      { kind: 'swatches', name: 'exteriorColor', label: 'اللون الخارجي', options: choices.COMMON_COLOR_CHOICES, more: choices.ALL_COLOR_CHOICES, review: { label: 'اللون' } },
      { kind: 'swatches', name: 'interior', label: 'اللون الداخلي', options: choices.COMMON_COLOR_CHOICES, more: choices.ALL_COLOR_CHOICES, note: 'اختياري', ruled: true, review: { label: 'اللون', prefix: 'داخلي ' } },
    ],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'sparkles-outline',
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
  icon: 'speedometer-outline',
  sectionIcon: 'car-outline',
  summary: specsSummary,
  headline: () => ({ title: 'تفاصيل سيارتك', sub: 'كل ما كانت أوضح، كل ما لقاها المشتري أسرع' }),
  blocks: specCards,
}

const priceStep: FormStep = {
  name: 'السعر',
  title: 'السعر والموقع',
  icon: 'cash-outline',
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
      icon: 'cash-outline',
      title: (v) => (isWanted(v) ? 'الميزانية المتوقعة' : 'سعر البيع'),
      when: isForSaleOrWanted,
      fields: [
        { kind: 'price', name: 'price', label: 'السعر' },
        { kind: 'switch', name: 'isPriceNegotiable', label: 'السعر قابل للتفاوض', hint: 'تظهر كلمة «قابل للتفاوض» على الإعلان', icon: 'pricetag-outline', review: { label: 'التفاوض', on: 'قابل للتفاوض', off: 'سعر ثابت' } },
      ],
    },
    {
      kind: 'card',
      id: 'rent',
      icon: 'cash-outline',
      title: 'الإيجار',
      note: 'واحد على الأقل',
      when: isRental,
      fields: [
        { kind: 'price', name: 'dailyPrice', label: 'باليوم', caption: 'باليوم', half: true },
        { kind: 'price', name: 'monthlyPrice', label: 'بالشهر', caption: 'بالشهر', half: true },
      ],
    },
    {
      kind: 'card',
      id: 'terms',
      icon: 'document-text-outline',
      title: 'شروط الإيجار',
      when: isRental,
      fields: [
        { kind: 'number', name: 'minRentalDays', label: 'أقل مدة', unit: 'يوم', placeholder: '3', maxLength: 3, half: true },
        { kind: 'number', name: 'depositAmount', label: 'التأمين المسترد', unit: 'ر.ع', placeholder: '100', maxLength: 6, decimal: true, half: true },
        { kind: 'number', name: 'kmLimitPerDay', label: 'الحد اليومي المسموح', unit: 'كم', isGrouped: true, placeholder: '250', maxLength: 5, review: { label: 'الحد اليومي' } },
        { kind: 'segmented', name: 'cancellationPolicy', label: 'سياسة الإلغاء', options: choices.CANCELLATION_CHOICES },
        { kind: 'switch', name: 'withDriver', label: 'مع سائق', hint: 'السيارة متوفرة بسائق', icon: 'person-outline', ruled: true, review: { label: 'الإضافات', on: 'مع سائق', off: '' } },
        { kind: 'switch', name: 'deliveryAvailable', label: 'التوصيل متوفر', hint: 'توصيل السيارة لموقع العميل', icon: 'car-outline', review: { label: 'الإضافات', on: 'التوصيل', off: '' } },
        { kind: 'switch', name: 'insuranceIncluded', label: 'شامل التأمين الشامل', hint: 'سعر الإيجار يشمل التأمين', icon: 'lock-closed-outline', review: { label: 'الإضافات', on: 'شامل التأمين', off: '' } },
      ],
    },
    {
      kind: 'card',
      id: 'location',
      icon: 'location-outline',
      title: 'الموقع',
      note: 'الخريطة اختيارية',
      fields: [
        {
          kind: 'own',
          names: ['governorateId', 'wilayaId'],
          render: () => <LocationField mapTitle="موقع السيارة على الخريطة" />,
          rows: locationRows,
        },
      ],
    },
    {
      kind: 'card',
      id: 'contact',
      icon: 'chatbubble-outline',
      title: 'التواصل',
      fields: [{ kind: 'own', names: ['whatsappEnabled'], render: () => <WhatsappField />, rows: whatsappRows }],
    },
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const CAR_STEPS: readonly FormStep[] = [typeStep, photosStep, specsStep, priceStep]
