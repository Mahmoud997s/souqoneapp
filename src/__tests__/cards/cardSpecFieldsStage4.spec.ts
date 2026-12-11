import { mapBusToCard, mapEquipmentToCard, mapServiceToCard } from '../../utils/mappers'

/** Stage 4: the fields the new spec pill row needs, copied from the server row by the mappers. */
describe('bus card item carries the model', () => {
  it('copies the model', () => {
    expect(mapBusToCard({ id: 'b1', model: 'Coaster' }).model).toBe('Coaster')
  })

  it.each([undefined, null, ''])('leaves it out when the row has %p', (model) => {
    expect(mapBusToCard({ id: 'b1', model }).model).toBeUndefined()
  })
})

describe('equipment card item carries the equipment type code', () => {
  it('copies the type code', () => {
    expect(mapEquipmentToCard({ id: 'e1', equipmentType: 'EXCAVATOR' }).equipmentType).toBe('EXCAVATOR')
  })

  it('reads the details object when the row keeps the type there', () => {
    expect(mapEquipmentToCard({ id: 'e1', details: { equipmentType: 'LOADER' } }).equipmentType).toBe('LOADER')
  })

  it('leaves it out when the row has none', () => {
    expect(mapEquipmentToCard({ id: 'e1' }).equipmentType).toBeUndefined()
  })
})

describe('service card item carries the working days', () => {
  it('copies the days in the server order', () => {
    const days = ['السبت', 'الأحد', 'الاثنين']
    expect(mapServiceToCard({ id: 's1', workingDays: days }).workingDays).toEqual(days)
  })

  it('drops empty and non-text entries', () => {
    expect(mapServiceToCard({ id: 's1', workingDays: ['السبت', '', null, 5, ' '] }).workingDays).toEqual(['السبت'])
  })

  it.each([undefined, null, [], 'السبت'])('leaves it out when the row has %p', (workingDays) => {
    expect(mapServiceToCard({ id: 's1', workingDays }).workingDays).toBeUndefined()
  })
})
