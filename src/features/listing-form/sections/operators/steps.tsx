import { COUNT_WORDS } from '../../../../utils/countWords'
import { countAr } from '../../../../utils/countAr'
import { SECTION_NAMES } from '../../../../constants/sectionNames'
import { FORM_CONTRACT } from '../../contract/validateValues'
import { CONTACT_CARD, locationCard, NEGOTIABLE_FIELD, pricePairCard } from '../../form/commonBlocks'
import type { FormStep } from '../../form/types'
import { LicencesField } from './LicencesField'
import { EQUIPMENT_CHOICES, ROLE_CHOICES } from './options'
import { PortraitField } from './PortraitField'
import { equipmentSummary, rateSummary, roleSummary } from './summaries'
import { operatorValues } from './values'

const { title, description, specializations } = FORM_CONTRACT.operators.fields

const roleStep: FormStep = {
  name: 'المهنة',
  title: 'البيانات المهنية',
  icon: 'person',
  summary: roleSummary,
  headline: () => ({ title: 'عرّف بنفسك', sub: 'أصحاب المعدات يشوفون بطاقتك ويتواصلون معك' }),
  blocks: [
    { kind: 'card', id: 'portrait', fields: [{ kind: 'own', names: ['profileImageUrl'], render: () => <PortraitField /> }] },
    {
      kind: 'card',
      id: 'role',
      icon: 'person',
      title: 'دورك',
      note: 'مطلوب',
      fields: [{ kind: 'rows', name: 'operatorType', label: 'الدور', options: ROLE_CHOICES, unlabeled: true }],
    },
    {
      kind: 'card',
      id: 'about',
      icon: 'doc',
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
  icon: 'crane',
  summary: equipmentSummary,
  headline: () => ({ title: 'معداتك ورخصك', sub: 'اختر كل المعدات اللي تعرف تشغلها' }),
  blocks: [
    {
      kind: 'card',
      id: 'equipment',
      icon: 'crane',
      title: 'المعدات المصرح بتشغيلها',
      note: (v) => {
        const count = operatorValues(v).equipmentTypes?.length ?? 0
        return count > 0 ? `${count} مختارة` : 'مطلوب'
      },
      fields: [{ kind: 'tiles', name: 'equipmentTypes', label: SECTION_NAMES.equipment, options: EQUIPMENT_CHOICES, columns: 3, isMany: true, unlabeled: true }],
    },
    {
      kind: 'card',
      id: 'licences',
      icon: 'badge',
      title: 'الرخص والشهادات',
      note: 'واحدة على الأقل',
      fields: [{ kind: 'own', names: ['certifications'], render: () => <LicencesField /> }],
    },
    {
      kind: 'card',
      id: 'skills',
      icon: 'spark',
      title: 'تخصصات إضافية',
      note: (v) => {
        const count = operatorValues(v).specializations?.length ?? 0
        return count > 0 ? countAr(count, COUNT_WORDS.specialty) : 'اختياري'
      },
      fields: [{ kind: 'chips', name: 'specializations', label: 'التخصصات', options: [], own: { placeholder: 'مثال: حفر الخنادق العميقة', maxLength: specializations.maxLength! }, unlabeled: true }],
    },
  ],
}

const rateStep: FormStep = {
  name: 'الأجر',
  title: 'الأجر والموقع',
  icon: 'coin',
  summary: rateSummary,
  headline: () => ({ title: 'الأجر ومكانك', sub: 'تظهر بطاقتك للباحثين القريبين' }),
  blocks: [
    pricePairCard('الأجر المتوقع', [
      { kind: 'price', name: 'dailyRate', label: 'باليوم', caption: 'باليوم', half: true },
      { kind: 'price', name: 'hourlyRate', label: 'بالساعة', caption: 'بالساعة', half: true },
    ]),
    { kind: 'card', id: 'negotiable', fields: [NEGOTIABLE_FIELD] },
    locationCard(null),
    CONTACT_CARD,
  ],
}

/** The steps that fill the card; the last one publishes it. */
export const OPERATOR_STEPS: readonly FormStep[] = [roleStep, equipmentStep, rateStep]
