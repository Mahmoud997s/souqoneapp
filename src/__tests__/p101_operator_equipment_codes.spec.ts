import {
  normalizeOperatorEquipmentType,
  normalizeOperatorEquipmentTypes,
} from '../constants/operators'
import { buildOperatorPayload } from '../utils/operator-payload'
import { mapOperatorDetail } from '../features/listing-detail/data/mappers/mapOperatorDetail'
import { getEquipmentTypeLabel } from '../utils/equipment-mappers'
import { useOperatorWizardStore } from '../store/operatorWizardStore'
import type { OperatorDetailApi } from '../types/operatorDetailApi.types'
import type { EquipmentType } from '../types/equipment.types'

const ALL_15_CODES: EquipmentType[] = [
  'EXCAVATOR',
  'LOADER',
  'BULLDOZER',
  'CRANE',
  'FORKLIFT',
  'CONCRETE_MIXER',
  'GENERATOR',
  'COMPRESSOR',
  'SCAFFOLDING',
  'WELDING_MACHINE',
  'TRUCK',
  'DUMP_TRUCK',
  'WATER_TANKER',
  'LIGHT_EQUIPMENT',
  'OTHER_EQUIPMENT',
]

describe('P1-01 Operator Equipment Types Standardization (D-318)', () => {
  beforeEach(() => {
    useOperatorWizardStore.getState().resetDraft()
  })

  describe('1. Constants & Catalog (src/constants/operators.ts)', () => {
    it('normalizes all 15 enum codes and legacy Arabic labels while returning null for removed/unknown items', () => {
      for (const code of ALL_15_CODES) {
        expect(normalizeOperatorEquipmentType(code)).toBe(code)
        expect(normalizeOperatorEquipmentType(` ${code.toLowerCase()} `)).toBe(code)
      }

      const legacySamples: Array<[string, EquipmentType]> = [
        ['حفار', 'EXCAVATOR'],
        ['لودر', 'LOADER'],
        ['لودر / شيول', 'LOADER'],
        ['بلدوزر', 'BULLDOZER'],
        ['جرافة', 'BULLDOZER'],
        ['بلدوزر / جرافة', 'BULLDOZER'],
        ['كرين', 'CRANE'],
        ['كرين / رافعة', 'CRANE'],
        ['رافعة', 'CRANE'],
        ['رافعة شوكية', 'FORKLIFT'],
        ['قلاب', 'DUMP_TRUCK'],
        ['شاحنة تفريغ', 'DUMP_TRUCK'],
        ['شاحنة تفريغ (قلاب)', 'DUMP_TRUCK'],
        ['شاحنة ثقيلة', 'TRUCK'],
        ['شاحنة', 'TRUCK'],
        ['شاحنة نقل', 'TRUCK'],
        ['خلاطة خرسانة', 'CONCRETE_MIXER'],
        ['صهريج مياه', 'WATER_TANKER'],
        ['مولد كهرباء', 'GENERATOR'],
        ['ضاغط هواء', 'COMPRESSOR'],
        ['كمبروسر', 'COMPRESSOR'],
        ['سقالات', 'SCAFFOLDING'],
        ['ماكينة لحام', 'WELDING_MACHINE'],
        ['معدات خفيفة', 'LIGHT_EQUIPMENT'],
        ['معدات أخرى', 'OTHER_EQUIPMENT'],
      ]

      for (const [legacy, expected] of legacySamples) {
        expect(normalizeOperatorEquipmentType(legacy)).toBe(expected)
      }

      for (const removed of ['جريدر', 'مدحلة', 'بوبكات', 'SUBMARINE', '', null, undefined, 42]) {
        expect(normalizeOperatorEquipmentType(removed)).toBeNull()
      }

      expect(
        normalizeOperatorEquipmentTypes(['حفار', 'EXCAVATOR', 'جريدر', 'قلاب', 'مدحلة', 'شاحنة ثقيلة'])
      ).toEqual(['EXCAVATOR', 'DUMP_TRUCK', 'TRUCK'])
    })
  })

  describe('2. Payload Builder & Wizard Store (src/utils/operator-payload.ts, operatorWizardStore.ts)', () => {
    it('buildOperatorPayload normalizes Arabic/legacy equipmentTypes to enum codes and never emits Arabic', () => {
      const payload = buildOperatorPayload({
        title: 'مشغل معدات ثقيلة معتمد',
        description: 'خبرة 8 سنوات في تشغيل الحفارات واللوادر',
        operatorType: 'OPERATOR',
        experienceYears: '8',
        equipmentTypes: ['حفار', 'لودر / شيول', 'جريدر', 'بوبكات', 'EXCAVATOR', 'WELDING_MACHINE'],
        specializations: ['حفر'],
        certifications: ['رخصة ثقيلة'],
        dailyRate: '40',
        hourlyRate: '',
        currency: 'OMR',
        isPriceNegotiable: true,
        governorateId: 1,
        wilayaId: 101,
        whatsappEnabled: true,
      })

      expect(payload.equipmentTypes).toEqual(['EXCAVATOR', 'LOADER', 'WELDING_MACHINE'])
      for (const code of payload.equipmentTypes as string[]) {
        expect(/[\u0600-\u06FF]/.test(code)).toBe(false)
      }
    })

    it('operatorWizardStore normalizes equipmentTypes on setFormData, setFormField, and AsyncStorage draft merge', async () => {
      const store = useOperatorWizardStore.getState()

      store.setFormData({
        equipmentTypes: ['حفار', 'جريدر', 'FORKLIFT'],
      })
      expect(useOperatorWizardStore.getState().formData.equipmentTypes).toEqual([
        'EXCAVATOR',
        'FORKLIFT',
      ])

      store.setFormField('equipmentTypes', ['قلاب', 'شاحنة ثقيلة', 'مدحلة'])
      expect(useOperatorWizardStore.getState().formData.equipmentTypes).toEqual([
        'DUMP_TRUCK',
        'TRUCK',
      ])

      const persistOptions = useOperatorWizardStore.persist.getOptions()
      const currentState = useOperatorWizardStore.getState()
      const rehydrated = persistOptions.merge?.(
        {
          currentStep: 2,
          formData: {
            ...currentState.formData,
            equipmentTypes: ['بلدوزر', 'مدحلة', 'CRANE'],
          },
        },
        currentState
      )
      expect(rehydrated?.formData.equipmentTypes).toEqual(['BULLDOZER', 'CRANE'])
    })
  })

  describe('3. Detail Mapper (src/features/listing-detail/data/mappers/mapOperatorDetail.ts)', () => {
    const baseApi: OperatorDetailApi = {
      id: 'op-p101',
      slug: 'op-p101',
      title: 'مشغل معتمد',
      description: 'وصف تفصيلي للخبرة المهنية',
      operatorType: 'OPERATOR',
      equipmentTypes: [],
      certifications: [],
      specializations: [],
      status: 'ACTIVE',
      isPriceNegotiable: true,
      whatsappEnabled: false,
      isAvailableForWork: true,
      viewCount: 10,
      userId: 'user-1',
      user: { id: 'user-1', username: 'op1', createdAt: '2025-01-01T00:00:00Z' },
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    }

    it('maps all 15 enum codes and normalizes legacy Arabic strings without silently dropping unknown non-empty values', () => {
      const vmAll15 = mapOperatorDetail({
        ...baseApi,
        equipmentTypes: ALL_15_CODES,
      })
      expect(vmAll15.equipmentTypes).toHaveLength(15)
      for (const code of ALL_15_CODES) {
        expect(vmAll15.equipmentTypes).toContainEqual({
          value: code,
          label: getEquipmentTypeLabel(code),
        })
      }

      const vmMixed = mapOperatorDetail({
        ...baseApi,
        equipmentTypes: ['CRANE', 'حفار', 'جريدر', 'SUBMARINE', '   '] as unknown as EquipmentType[],
      })

      expect(vmMixed.equipmentTypes).toEqual([
        { value: 'CRANE', label: getEquipmentTypeLabel('CRANE') },
        { value: 'EXCAVATOR', label: getEquipmentTypeLabel('EXCAVATOR') },
        { value: 'OTHER_EQUIPMENT', label: 'جريدر' },
        { value: 'OTHER_EQUIPMENT', label: 'SUBMARINE' },
      ])
    })
  })
})
