import { MAX_IMAGES_BY_SECTION } from '../../../../constants/options/imageLimits'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { aboutFields, CONTACT_CARD, locationCard, photosStep, priceAndPlaceStep } from '../../form/commonBlocks'
import { PhotosField, type PhotoTip } from '../../form/PhotosField'
import type { FormStep } from '../../form/types'
import * as choices from './options'
import { dayRows, DaysField, hourRows, HoursField } from './ScheduleFields'
import { specialisationRows, SpecialisationsField } from './SpecialisationsField'
import { detailsSummary, priceSummary, providerSummary, scheduleSummary } from './summaries'

const { providerName } = FORM_CONTRACT.services.fields

/** The server limits neither of these; this is the prototype's length. */
const LINE_MAX_LENGTH = 200

const providerStep: FormStep = {
  name: 'النوع',
  title: 'الخدمة ومقدمها',
  icon: 'tag',
  sectionIcon: 'wrench',
  summary: providerSummary,
  headline: () => ({ title: 'وش خدمتك؟', sub: 'نوع الخدمة ومين يقدمها' }),
  blocks: [
    {
      kind: 'card',
      id: 'type',
      icon: 'wrench',
      title: 'نوع الخدمة',
      note: 'مطلوب',
      fields: [{ kind: 'tiles', name: 'serviceType', label: 'نوع الخدمة', options: choices.TYPE_CHOICES, columns: 3, isCategory: true, unlabeled: true }],
    },
    {
      kind: 'card',
      id: 'provider',
      icon: 'person',
      title: 'مقدم الخدمة',
      fields: [
        { kind: 'pills', name: 'providerType', label: 'الصفة', options: choices.PROVIDER_CHOICES },
        { kind: 'text', name: 'providerName', label: 'اسم الورشة أو مقدم الخدمة', placeholder: 'مثال: كراج النجوم', maxLength: providerName.maxLength!, hideCount: true, review: { label: 'الاسم', isWide: true } },
      ],
    },
  ],
}

const PHOTO_TIPS: PhotoTip[] = [
  { icon: 'image', label: 'المكان من برا' },
  { icon: 'wrench', label: 'أثناء الشغل' },
  { icon: 'cog', label: 'معداتك' },
  { icon: 'spark', label: 'قبل وبعد' },
]

const servicePhotos = photosStep(() => (
  <PhotosField max={MAX_IMAGES_BY_SECTION.services} art={choices.SERVICE_ART} emptyTitle="أضف صور الخدمة أو المركز" isOptional={false} tips={PHOTO_TIPS} />
))

const detailsStep: FormStep = {
  name: 'التفاصيل',
  title: 'التفاصيل',
  icon: 'doc',
  summary: detailsSummary,
  headline: () => ({ title: 'تفاصيل الخدمة', sub: 'اكتب وش تقدم وليش يختارونك' }),
  blocks: [
    {
      kind: 'card',
      id: 'about',
      icon: 'doc',
      title: 'عرّف بالخدمة',
      fields: aboutFields(FORM_CONTRACT.services.fields, { title: 'مثال: فحص وصيانة شاملة للسيارات اليابانية', description: 'الخدمات والأجهزة والخبرة' }, true),
    },
    {
      kind: 'card',
      id: 'specialisations',
      icon: 'spark',
      title: 'التخصصات',
      note: 'اختياري',
      fields: [{ kind: 'own', names: ['specializations'], render: () => <SpecialisationsField />, rows: specialisationRows }],
    },
    {
      kind: 'card',
      id: 'home',
      fields: [{ kind: 'switch', name: 'isHomeService', label: 'خدمة في موقع العميل', hint: 'تنتقل لموقع العميل أو خدمة متنقلة', icon: 'tow', review: { label: 'في موقع العميل', isWide: true } }],
    },
  ],
}

const scheduleStep: FormStep = {
  name: 'الأوقات',
  title: 'أوقات العمل',
  icon: 'clock',
  summary: scheduleSummary,
  headline: () => ({ title: 'متى تشتغل؟', sub: 'اختياري. لو تركتها فاضية تظهر «غير محدد»' }),
  blocks: [
    { kind: 'card', id: 'days', icon: 'cal', title: 'أيام العمل', fields: [{ kind: 'own', names: ['workingDays'], render: () => <DaysField />, rows: dayRows }] },
    { kind: 'card', id: 'hours', icon: 'clock', title: 'ساعات العمل', fields: [{ kind: 'own', names: ['workingHoursOpen', 'workingHoursClose'], render: () => <HoursField />, rows: hourRows }] },
  ],
}

const priceStep: FormStep = {
  ...priceAndPlaceStep(priceSummary, [
    {
      kind: 'card',
      id: 'price',
      icon: 'coin',
      title: 'سعر الخدمة',
      fields: [
        { kind: 'price', name: 'priceFrom', label: 'يبدأ من', caption: 'يبدأ من', half: true, review: { label: 'السعر', prefix: 'من ', empty: '' } },
        { kind: 'price', name: 'priceTo', label: 'إلى', caption: 'إلى (اختياري)', half: true, review: { label: 'السعر', prefix: 'إلى ', joiner: ' ', empty: '' } },
      ],
    },
    locationCard('موقع الخدمة على الخريطة', [
      { kind: 'text', name: 'address', label: 'العنوان التفصيلي (اختياري)', placeholder: 'مثال: المنطقة الصناعية، شارع 8', maxLength: LINE_MAX_LENGTH, hideCount: true, review: { label: 'العنوان', isWide: true } },
    ]),
    {
      kind: 'card',
      id: 'link',
      icon: 'link',
      title: 'رابط (اختياري)',
      fields: [{ kind: 'text', name: 'website', label: 'الموقع الإلكتروني أو الحساب', placeholder: 'instagram.com/mygarage', maxLength: LINE_MAX_LENGTH, isCode: true, review: { label: 'الرابط', isWide: true } }],
    },
    CONTACT_CARD,
  ]),
  headline: () => ({ title: 'سعرك ومكانك', sub: 'سعر «يبدأ من» يظهر على إعلانك' }),
}

/** The steps that fill the ad; the review is drawn after them. */
export const SERVICE_STEPS: readonly FormStep[] = [providerStep, servicePhotos, detailsStep, scheduleStep, priceStep]
