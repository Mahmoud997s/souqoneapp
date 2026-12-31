import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { MIN_LISTING_YEAR_BY_SECTION } from '../../../../utils/listingYear'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { locationCard, photosStep, SALE_PRICE_FIELDS, WHATSAPP_BLOCK } from '../../form/commonBlocks'
import { useFormValue } from '../../form/context'
import { PhotosField } from '../../form/PhotosField'
import type { FormStep } from '../../form/types'
import { CompatibilityField, fitRows } from './CompatibilityField'
import * as choices from './options'
import { detailsSummary, fitSummary, priceSummary, typeSummary } from './summaries'
import { isWanted, partValues } from './values'

const { title, description } = FORM_CONTRACT.parts.fields

const typeStep: FormStep = {
  name: 'التصنيف',
  title: 'التصنيف',
  icon: 'pricetag-outline',
  summary: typeSummary,
  headline: () => ({ title: 'وش القطعة؟', sub: 'نوع الإعلان وفئة القطعة' }),
  blocks: [
    { kind: 'cards', name: 'dealType', label: 'نوع الإعلان', options: choices.DEAL_CHOICES },
    {
      kind: 'card',
      id: 'category',
      icon: 'construct-outline',
      title: 'فئة القطعة',
      fields: [{ kind: 'tiles', name: 'partCategory', label: 'الفئة', options: choices.CATEGORY_CHOICES, columns: 3 }],
    },
    {
      kind: 'card',
      id: 'state',
      icon: 'pricetag-outline',
      title: 'الحالة والأصالة',
      fields: [
        { kind: 'segmented', name: 'condition', label: 'حالة القطعة', options: choices.CONDITION_CHOICES },
        { kind: 'segmented', name: 'isOriginal', label: 'أصالة القطعة', options: choices.ORIGIN_CHOICES },
      ],
    },
  ],
}

function PartPhotos() {
  const isOptional = useFormValue<string>('dealType') === 'WANTED'
  return <PhotosField max={MAX_IMAGES_BY_SECTION.parts} art={choices.PART_ART} emptyTitle="أضف صور القطعة" isOptional={isOptional} />
}

const partPhotos = photosStep(() => <PartPhotos />)

const detailsStep: FormStep = {
  name: 'المواصفات',
  title: 'المواصفات والضمان',
  icon: 'settings-outline',
  summary: detailsSummary,
  headline: () => ({ title: 'تفاصيل القطعة', sub: 'رقم القطعة يسهّل على المشتري يتأكد' }),
  blocks: [
    {
      kind: 'card',
      id: 'about',
      icon: 'document-text-outline',
      title: 'عرّف بالقطعة',
      fields: [
        { kind: 'text', name: 'title', label: 'عنوان الإعلان', placeholder: 'مثال: مكينة كامري 2020 أصلية', maxLength: title.maxLength! },
        { kind: 'text', name: 'description', label: 'الوصف', placeholder: 'حالة القطعة وتوافقها وأي ملاحظات', maxLength: description.maxLength!, multiline: true },
        { kind: 'text', name: 'partNumber', label: 'رقم القطعة', placeholder: 'مثال: 04465-33320', maxLength: 50 },
      ],
    },
    {
      kind: 'card',
      id: 'stock',
      icon: 'cube-outline',
      title: 'الكمية والضمان',
      note: 'اختياري',
      fields: [
        { kind: 'tiles', name: 'quantity', label: 'الكمية المتوفرة', options: choices.QUANTITY_CHOICES, columns: 3 },
        { kind: 'switch', name: 'hasWarranty', label: 'القطعة تشمل ضمان', hint: 'الضمان يزيد ثقة المشتري', icon: 'shield-checkmark-outline' },
        { kind: 'tiles', name: 'warrantyDuration', label: 'مدة الضمان', options: choices.WARRANTY_CHOICES, columns: 3, when: (v) => Boolean(partValues(v).hasWarranty) },
      ],
    },
  ],
}

const fitStep: FormStep = {
  name: 'التوافق',
  title: 'توافق المركبات',
  icon: 'car-outline',
  summary: fitSummary,
  headline: () => ({ title: 'تركب على أي سيارة؟', sub: 'كل الحقول هنا اختيارية، وتساعد المشتري يلقاها' }),
  blocks: [
    {
      kind: 'card',
      id: 'fit',
      icon: 'car-outline',
      title: 'المركبات المتوافقة',
      fields: [
        {
          kind: 'own',
          names: ['compatibleVehicleTypes', 'compatibleMakes', 'compatibleModels'],
          render: () => <CompatibilityField />,
          rows: fitRows,
        },
      ],
    },
    {
      kind: 'card',
      id: 'years',
      icon: 'calendar-outline',
      title: 'سنوات الصنع',
      note: 'اختياري',
      fields: [
        { kind: 'years', name: 'yearFrom', label: 'من سنة', minYear: MIN_LISTING_YEAR_BY_SECTION.parts },
        { kind: 'years', name: 'yearTo', label: 'إلى سنة', minYear: MIN_LISTING_YEAR_BY_SECTION.parts },
      ],
    },
  ],
}

const priceStep: FormStep = {
  name: 'السعر',
  title: 'السعر والموقع',
  icon: 'cash-outline',
  summary: priceSummary,
  headline: (v) =>
    isWanted(v)
      ? { title: 'ميزانيتك', sub: 'تساعد البائعين يعرضون المناسب' }
      : { title: 'حدد سعرك', sub: 'السعر يظهر بالخط الكبير على إعلانك' },
  blocks: [
    {
      kind: 'card',
      id: 'price',
      icon: 'cash-outline',
      title: (v) => (isWanted(v) ? 'الميزانية المتوقعة' : 'السعر المطلوب'),
      fields: SALE_PRICE_FIELDS,
    },
    locationCard('موقع القطعة على الخريطة'),
    WHATSAPP_BLOCK,
  ],
}

/** The steps that fill the ad; the review is drawn after them. */
export const PART_STEPS: readonly FormStep[] = [typeStep, partPhotos, detailsStep, fitStep, priceStep]
