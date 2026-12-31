import { LocationField, locationRows } from '../../form/LocationField'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { useFormValue } from '../../form/context'
import { PhotosField } from '../../form/PhotosField'
import type { Card, FormStep, FormValues } from '../../form/types'
import { WhatsappField, whatsappRows } from '../../form/WhatsappField'
import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import type { CarFormData } from '../../../../types/carForm.types'
import { CatalogField } from './CatalogField'
import * as choices from './options'
import { photosSummary, priceSummary, specsSummary, typeSummary, vehicleRows } from './summaries'
import { hasMileage, isForSaleOrWanted, isRental, isWanted } from './values'

const { title, description } = FORM_CONTRACT.cars.fields

const typeStep: FormStep = {
  name: 'النوع',
  title: 'النوع والوصف',
  icon: 'pricetag-outline',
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
  return <PhotosField max={MAX_IMAGES_BY_SECTION.cars} art={CAR_BODY_IMAGES.SUV} emptyTitle="أضف صور سيارتك" isOptional={isOptional} />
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
    fields: [{ kind: 'tiles', name: 'bodyType', label: 'الشكل', options: choices.BODY_CHOICES, columns: 3, note: 'اختياري' }],
  },
  {
    kind: 'card',
    id: 'engine',
    icon: 'settings-outline',
    title: 'المحرك والحركة',
    fields: [
      { kind: 'tiles', name: 'fuelType', label: 'نوع الوقود', options: choices.FUEL_CHOICES, columns: 4 },
      { kind: 'segmented', name: 'transmission', label: 'ناقل الحركة', options: choices.TRANSMISSION_CHOICES },
      { kind: 'tiles', name: 'driveType', label: 'نظام الدفع', options: choices.DRIVE_CHOICES, columns: 2 },
    ],
  },
  {
    kind: 'card',
    id: 'colors',
    icon: 'color-palette-outline',
    title: 'الألوان',
    fields: [
      { kind: 'swatches', name: 'exteriorColor', label: 'اللون الخارجي', options: choices.COMMON_COLOR_CHOICES, more: choices.ALL_COLOR_CHOICES },
      { kind: 'swatches', name: 'interior', label: 'اللون الداخلي', options: choices.COMMON_COLOR_CHOICES, more: choices.ALL_COLOR_CHOICES, note: 'اختياري' },
    ],
  },
  {
    kind: 'card',
    id: 'extras',
    icon: 'sparkles-outline',
    title: 'تفاصيل ومميزات',
    note: 'اختياري',
    folded: true,
    fields: [
      { kind: 'number', name: 'engineSize', label: 'سعة المحرك', unit: 'CC', placeholder: '3500', maxLength: 5 },
      { kind: 'number', name: 'horsepower', label: 'الأحصنة', unit: 'حصان', placeholder: '409', maxLength: 4 },
      { kind: 'counter', name: 'doors', label: 'الأبواب', min: 1, start: 4 },
      { kind: 'counter', name: 'seats', label: 'المقاعد', min: 1, start: 5 },
      { kind: 'chips', name: 'features', label: 'المميزات', options: choices.FEATURE_CHOICES, addPlaceholder: 'ميزة ثانية؟ اكتبها' },
    ],
  },
]

const specsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات',
  icon: 'speedometer-outline',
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
        { kind: 'switch', name: 'isPriceNegotiable', label: 'السعر قابل للتفاوض', hint: 'تظهر كلمة «قابل للتفاوض» على الإعلان', icon: 'pricetag-outline' },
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
        { kind: 'number', name: 'dailyPrice', label: 'باليوم', unit: 'ر.ع', placeholder: '0', maxLength: 6, decimal: true },
        { kind: 'number', name: 'monthlyPrice', label: 'بالشهر', unit: 'ر.ع', placeholder: '0', maxLength: 7, decimal: true },
      ],
    },
    {
      kind: 'card',
      id: 'terms',
      icon: 'document-text-outline',
      title: 'شروط الإيجار',
      when: isRental,
      fields: [
        { kind: 'number', name: 'minRentalDays', label: 'أقل مدة', unit: 'يوم', placeholder: '3', maxLength: 3 },
        { kind: 'number', name: 'depositAmount', label: 'التأمين المسترد', unit: 'ر.ع', placeholder: '100', maxLength: 6, decimal: true },
        { kind: 'number', name: 'kmLimitPerDay', label: 'الحد اليومي المسموح', unit: 'كم', isGrouped: true, placeholder: '250', maxLength: 5 },
        { kind: 'segmented', name: 'cancellationPolicy', label: 'سياسة الإلغاء', options: choices.CANCELLATION_CHOICES },
        { kind: 'switch', name: 'withDriver', label: 'مع سائق', hint: 'السيارة متوفرة بسائق', icon: 'person-outline' },
        { kind: 'switch', name: 'deliveryAvailable', label: 'التوصيل متوفر', hint: 'توصيل السيارة لموقع العميل', icon: 'car-outline' },
        { kind: 'switch', name: 'insuranceIncluded', label: 'شامل التأمين الشامل', hint: 'سعر الإيجار يشمل التأمين', icon: 'lock-closed-outline' },
      ],
    },
    {
      kind: 'card',
      id: 'location',
      icon: 'location-outline',
      title: 'الموقع',
      fields: [
        {
          kind: 'own',
          names: ['governorateId', 'wilayaId'],
          render: () => <LocationField mapTitle="موقع السيارة على الخريطة" />,
          rows: locationRows,
        },
      ],
    },
    { kind: 'own', names: ['whatsappEnabled'], render: () => <WhatsappField />, rows: whatsappRows },
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const CAR_STEPS: readonly FormStep[] = [typeStep, photosStep, specsStep, priceStep]
