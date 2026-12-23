import { getCardModel } from '../../components/cards/model/cardModel'
import { EQUIPMENT_CONDITIONS } from '../../constants/equipment'
import { mapEquipmentToCard } from '../../utils/mappers'
import * as equipmentMappers from '../../utils/equipment-mappers'

const { getEquipmentConditionLabel } = equipmentMappers

/** Short words that keep the meaning of the form option the seller picked. */
const expected: Record<string, string> = {
  NEW: 'جديدة',
  LIKE_NEW: 'شبه جديدة',
  USED: 'مستعملة',
  GOOD: 'تحتاج صيانة بسيطة',
  FAIR: 'حالة متوسطة',
  POOR: 'للصيانة أو قطع غيار',
}

const rentRow = (condition: string) => ({
  id: 'e1',
  title: 'حفار',
  price: 50,
  currency: 'OMR',
  dealType: 'RENTAL',
  condition,
})

describe('equipment condition words follow the form', () => {
  it('every condition the form offers has a short word, never the code', () => {
    for (const option of EQUIPMENT_CONDITIONS) {
      expect(getEquipmentConditionLabel(option.id)).toBe(expected[option.id])
    }
  })

  it('the review step says what the form said for GOOD, FAIR and POOR; the card mapper keeps the code for the card to word', () => {
    for (const code of ['GOOD', 'FAIR', 'POOR']) {
      expect(getEquipmentConditionLabel(code)).toBe(expected[code])
      expect(mapEquipmentToCard(rentRow(code)).condition).toBe(code)
    }
  })

  it('GOOD is never called "in good condition", since the form means it needs minor maintenance', () => {
    expect(getEquipmentConditionLabel('GOOD')).not.toBe('بحالة جيدة')
  })

  it('no condition and an unknown code keep their old results', () => {
    expect(getEquipmentConditionLabel(undefined)).toBe('غير محدد')
    expect(getEquipmentConditionLabel('')).toBe('غير محدد')
    expect(getEquipmentConditionLabel('SOMETHING_ELSE')).toBe('SOMETHING_ELSE')
    expect(getEquipmentConditionLabel('toString')).toBe('toString')
  })

  it('there is one short condition table: the mappers module keeps none of its own', () => {
    expect((equipmentMappers as Record<string, unknown>).EQUIPMENT_CONDITIONS).toBeUndefined()
  })

  it.each(['GOOD', 'FAIR', 'POOR'])('a card never says the code %s', (code) => {
    const { mark, specs } = getCardModel(mapEquipmentToCard(rentRow(code)))
    expect([mark, ...specs.map((spec) => spec.label)]).not.toContain(code)
  })
})
