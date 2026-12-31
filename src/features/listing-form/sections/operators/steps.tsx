import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { locationCard, WHATSAPP_BLOCK } from '../../form/commonBlocks'
import type { FormStep } from '../../form/types'
import { LicencesField, licenceRows } from './LicencesField'
import { EQUIPMENT_CHOICES, ROLE_CHOICES } from './options'
import { PortraitField, portraitRows } from './PortraitField'
import { equipmentSummary, rateSummary, roleSummary } from './summaries'
import { operatorValues } from './values'

const { title, description } = FORM_CONTRACT.operators.fields

const roleStep: FormStep = {
  name: 'المهنة',
  title: 'البيانات المهنية',
  icon: 'person-outline',
  summary: roleSummary,
  headline: () => ({ title: 'عرّف بنفسك', sub: 'أصحاب المعدات يشوفون بطاقتك ويتواصلون معك' }),
  blocks: [
    { kind: 'own', names: ['profileImageUrl'], render: () => <PortraitField />, rows: portraitRows },
    {
      kind: 'card',
      id: 'role',
      icon: 'person-outline',
      title: 'دورك',
      fields: [{ kind: 'cards', name: 'operatorType', label: 'الدور', options: ROLE_CHOICES, isStacked: true }],
    },
    {
      kind: 'card',
      id: 'about',
      icon: 'document-text-outline',
      title: 'التفاصيل المهنية',
      fields: [
        { kind: 'text', name: 'title', label: 'المسمى المهني', placeholder: 'مثال: مشغل معدات ثقيلة خبرة 10 سنوات', maxLength: title.maxLength! },
        { kind: 'number', name: 'experienceYears', label: 'سنوات الخبرة', unit: 'سنة', placeholder: '8', maxLength: 2 },
        { kind: 'text', name: 'description', label: 'نبذة عن خبرتك', placeholder: 'المشاريع السابقة وأوقات التوفر', maxLength: description.maxLength!, multiline: true },
      ],
    },
  ],
}

const equipmentStep: FormStep = {
  name: SECTION_NAMES.equipment,
  title: 'المعدات والرخص',
  icon: 'construct-outline',
  summary: equipmentSummary,
  headline: () => ({ title: 'معداتك ورخصك', sub: 'اختر كل المعدات اللي تعرف تشغلها' }),
  blocks: [
    {
      kind: 'card',
      id: 'equipment',
      icon: 'construct-outline',
      title: 'المعدات المصرح بتشغيلها',
      note: (v) => {
        const count = operatorValues(v).equipmentTypes?.length ?? 0
        return count > 0 ? `${count} مختارة` : ''
      },
      fields: [{ kind: 'tiles', name: 'equipmentTypes', label: SECTION_NAMES.equipment, options: EQUIPMENT_CHOICES, columns: 3, isMany: true }],
    },
    {
      kind: 'card',
      id: 'licences',
      icon: 'ribbon-outline',
      title: 'الرخص والشهادات',
      note: 'واحدة على الأقل',
      fields: [{ kind: 'own', names: ['certifications'], render: () => <LicencesField />, rows: licenceRows }],
    },
    {
      kind: 'card',
      id: 'skills',
      icon: 'sparkles-outline',
      title: 'تخصصات إضافية',
      note: 'اختياري',
      fields: [{ kind: 'chips', name: 'specializations', label: 'التخصصات', options: [], addPlaceholder: 'مثال: حفر الخنادق العميقة' }],
    },
  ],
}

const rateStep: FormStep = {
  name: 'الأجر',
  title: 'الأجر والموقع',
  icon: 'cash-outline',
  summary: rateSummary,
  headline: () => ({ title: 'الأجر ومكانك', sub: 'تظهر بطاقتك للباحثين القريبين' }),
  blocks: [
    {
      kind: 'card',
      id: 'rates',
      icon: 'cash-outline',
      title: 'الأجر المتوقع',
      note: 'واحد على الأقل',
      fields: [
        { kind: 'number', name: 'dailyRate', label: 'باليوم', unit: 'ر.ع', placeholder: '0', maxLength: 6, decimal: true },
        { kind: 'number', name: 'hourlyRate', label: 'بالساعة', unit: 'ر.ع', placeholder: '0', maxLength: 6, decimal: true },
        { kind: 'switch', name: 'isPriceNegotiable', label: 'الأجر قابل للتفاوض', hint: 'تظهر كلمة «قابل للتفاوض» على بطاقتك', icon: 'pricetag-outline' },
      ],
    },
    locationCard('موقع العمل على الخريطة'),
    WHATSAPP_BLOCK,
  ],
}

/** The steps that fill the card; the review is drawn after them. */
export const OPERATOR_STEPS: readonly FormStep[] = [roleStep, equipmentStep, rateStep]
