import { mapBusToCard, mapEquipmentToCard, mapOperatorToCard, mapServiceToCard } from '../../utils/mappers'

/** The fields a card's facts are written from. */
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

describe('equipment with no title of its own', () => {
  it.each([
    ['its type, make, model and year', { equipmentType: 'EXCAVATOR', make: 'CAT', model: '320', year: 2017 }, 'حفار CAT 320 2017'],
    ['what it has of them', { make: 'Volvo' }, 'Volvo'],
    ['nothing at all', {}, 'إعلان معدة'],
  ])('is named by %s', (_case, row, title) => {
    expect(mapEquipmentToCard({ id: 'e1', ...row }).title).toBe(title)
  })
})

describe('an operator', () => {
  it('is online by the listing, or by its owner when the listing does not say', () => {
    expect(mapOperatorToCard({ id: 'o1', isOnline: true }).isOnline).toBe(true)
    expect(mapOperatorToCard({ id: 'o1', user: { isOnline: true } }).isOnline).toBe(true)
    expect(mapOperatorToCard({ id: 'o1', isOnline: false, user: { isOnline: true } }).isOnline).toBe(false)
    expect(mapOperatorToCard({ id: 'o1' }).isOnline).toBe(false)
  })

  it('has one form of its time, whether the server sends text or milliseconds', () => {
    const time = '2026-12-20T10:00:00.000Z'
    expect(mapOperatorToCard({ id: 'o1', createdAt: time }).createdAt).toBe(time)
    expect(mapOperatorToCard({ id: 'o1', createdAt: Date.parse(time) }).createdAt).toBe(time)
    expect(mapOperatorToCard({ id: 'o1', createdAt: null }).createdAt).toBeUndefined()
  })
})
