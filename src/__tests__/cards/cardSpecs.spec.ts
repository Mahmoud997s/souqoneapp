import { TRANSMISSION_LABELS } from '../../constants/cars'
import { EQUIPMENT_CARD_CONDITION_LABELS } from '../../constants/equipment'
import { PART_CONDITION_LABELS } from '../../constants/parts'
import { formatCardMileage, formatCardYear, labelOrValue } from '../../utils/cardSpecs'

/** The inline expressions the vehicle cards used before stage 3.5, copied as they were. */
const legacy = {
  trans: (transRaw: unknown) =>
    transRaw === 'AUTOMATIC' ? 'أوتوماتيك' : transRaw === 'MANUAL' ? 'عادي' : transRaw,
  year: (yearData: unknown) => (yearData ? String(yearData) : 'N/A'),
  mileage: (mileageData: unknown) =>
    mileageData ? `${Number(mileageData).toLocaleString('en-US')} كم` : '',
  equipmentCondition: (eqCondition: unknown) =>
    eqCondition === 'NEW'
      ? 'جديدة'
      : eqCondition === 'USED'
      ? 'مستعملة'
      : eqCondition === 'LIKE_NEW'
      ? 'شبه جديدة'
      : eqCondition === 'REFURBISHED'
      ? 'مجددة'
      : eqCondition,
}

const codes: unknown[] = [
  'AUTOMATIC', 'MANUAL', 'CVT', 'automatic', '',
  'NEW', 'USED', 'LIKE_NEW', 'REFURBISHED', 'GOOD',
  'toString', 'constructor', undefined, null, 0, 7,
]

describe('labelOrValue matches the old inline lookups', () => {
  it.each(codes)('transmission %p', (code) => {
    expect(labelOrValue(TRANSMISSION_LABELS, code)).toEqual(legacy.trans(code))
  })

  // GOOD now shows the form's meaning on purpose (see condition/equipmentConditionLabel.spec.tsx).
  it.each(codes.filter((code) => code !== 'GOOD'))('equipment condition %p', (code) => {
    expect(labelOrValue(EQUIPMENT_CARD_CONDITION_LABELS, code)).toEqual(legacy.equipmentCondition(code))
  })
})

describe('formatCardYear / formatCardMileage match the old inline expressions', () => {
  const values: unknown[] = [2021, '2019', 0, '', undefined, null, 120000, '85000', 'abc']

  it.each(values)('year %p', (value) => {
    expect(formatCardYear(value)).toBe(legacy.year(value))
  })

  it.each(values)('mileage %p', (value) => {
    expect(formatCardMileage(value)).toBe(legacy.mileage(value))
  })

  it('formats mileage with thousands separators', () => {
    expect(formatCardMileage(120000)).toBe('120,000 كم')
  })
})

describe('shared label maps keep the values the cards and mappers used', () => {
  it('transmission labels', () => {
    expect(TRANSMISSION_LABELS).toEqual({ AUTOMATIC: 'أوتوماتيك', MANUAL: 'عادي' })
  })

  it('part condition labels (PartCard and mapPartToCard)', () => {
    expect(PART_CONDITION_LABELS).toEqual({
      NEW: 'جديد',
      LIKE_NEW: 'شبه جديد',
      USED: 'مستعمل',
      REFURBISHED: 'مجدد',
      GOOD: 'جيد',
      FAIR: 'مقبول',
    })
  })
})
