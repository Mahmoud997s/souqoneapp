import {
  normalizeOperatorEquipmentType,
  normalizeOperatorEquipmentTypes,
} from '../constants/operators'
import { operatorListingToFormData } from '../utils/listing-forms/operatorListingToFormData'
import { useOperatorWizardStore } from '../store/operatorWizardStore'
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
    useOperatorWizardStore.getState().resetForm()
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

  describe('2. Where equipment codes enter the form', () => {
    it('reads a saved draft and a published card back as codes, never Arabic', () => {
      const current = useOperatorWizardStore.getState()
      const rehydrated = useOperatorWizardStore.persist.getOptions().merge?.(
        { currentStep: 2, formData: { ...current.formData, equipmentTypes: ['بلدوزر', 'مدحلة', 'CRANE'] } },
        current,
      )
      expect(rehydrated?.formData.equipmentTypes).toEqual(['BULLDOZER', 'CRANE'])

      const opened = operatorListingToFormData({
        id: 'op-1',
        userId: 'u1',
        operatorType: 'OPERATOR',
        title: 'مشغل معدات ثقيلة معتمد',
        description: 'خبرة 8 سنوات',
        isAvailableForWork: true,
        equipmentTypes: ['حفار', 'لودر / شيول', 'جريدر', 'EXCAVATOR', 'WELDING_MACHINE'],
      })
      expect(opened.equipmentTypes).toEqual(['EXCAVATOR', 'LOADER', 'WELDING_MACHINE'])
    })
  })
})
