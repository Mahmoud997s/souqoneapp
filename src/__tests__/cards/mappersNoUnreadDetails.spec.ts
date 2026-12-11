import * as fs from 'fs'
import * as path from 'path'
import {
  mapListingToCard,
  mapServiceToCard,
  mapPartToCard,
  mapBusToCard,
  mapEquipmentToCard,
  mapOperatorToCard,
} from '../../utils/mappers'

// Each row fills every field the old `details` list was built from.
const rows = {
  car: { id: 'c1', title: 'كورولا', price: 4500, year: 2019, make: 'Toyota', model: 'Corolla', mileage: 90000, transmission: 'AUTOMATIC' },
  service: { id: 's1', serviceName: 'غسيل', price: 5, serviceType: 'CAR_WASH' },
  part: {
    id: 'p1', title: 'فرامل', price: 35, partCategory: 'BRAKES', partNumber: 'BR-1',
    compatibleMakes: ['Toyota'], compatibleModels: ['Camry'], yearFrom: 2015, yearTo: 2020,
  },
  bus: { id: 'b1', title: 'حافلة', price: 9000, busListingType: 'BUS_SALE', busType: 'COASTER', capacity: 30, year: 2018, mileage: 120000, make: 'Toyota' },
  equipment: {
    id: 'e1', title: 'حفار', price: 20000, equipmentType: 'EXCAVATOR', make: 'CAT', model: '320', year: 2017,
    hoursUsed: 5000, capacity: '20 طن', power: '150 حصان', weight: '22 طن',
  },
  operator: { id: 'o1', title: 'مشغل', dailyRate: 30, operatorType: 'DRIVER', experienceYears: 7 },
}

describe('card mappers no longer build the icon list that no card reads', () => {
  it.each([
    ['cars', () => mapListingToCard(rows.car)],
    ['services', () => mapServiceToCard(rows.service)],
    ['parts', () => mapPartToCard(rows.part)],
    ['buses', () => mapBusToCard(rows.bus)],
    ['equipment', () => mapEquipmentToCard(rows.equipment)],
    ['operators', () => mapOperatorToCard(rows.operator)],
  ])('%s card item has no details list', (_section, map) => {
    expect(Object.prototype.hasOwnProperty.call(map(), 'details')).toBe(false)
  })

  it('the card item type no longer declares the details list', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../../types/unified-card.types.ts'), 'utf8')
    expect(/^\s*details\?:/m.test(src)).toBe(false)
  })

  it('the raw row keeps its own details object, which some cards still read', () => {
    const raw = { id: 'b2', title: 'حافلة', details: { capacity: 25 } }
    expect(mapBusToCard(raw).raw.details).toEqual({ capacity: 25 })
  })
})
