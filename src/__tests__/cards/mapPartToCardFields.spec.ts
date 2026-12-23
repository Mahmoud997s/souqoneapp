import { mapPartToCard } from '../../utils/mappers'

/** A spare part row as the backend sends it (SparePart fields only). */
const usedPartRow = {
  id: 'p1', title: 'مضخة وقود', price: '35.500', currency: 'OMR', isPriceNegotiable: true,
  partCategory: 'ENGINE', condition: 'used', isOriginal: true, partNumber: '23221-0E010',
  compatibleMakes: ['Toyota', 'Lexus'], compatibleModels: ['Camry', 'ES'], yearFrom: 2015, yearTo: 2020,
  hasWarranty: true, warrantyDuration: 'THREE_MONTHS', compatibleVehicleTypes: ['CAR'], status: 'SOLD',
}

describe('mapPartToCard puts the part details on the flat item', () => {
  it('copies the fit and warranty fields and keeps the condition as the server code', () => {
    const card = mapPartToCard(usedPartRow)
    expect(card).toMatchObject({
      condition: 'USED',
      partCategory: 'ENGINE',
      isOriginal: true,
      partNumber: '23221-0E010',
      compatibleMakes: ['Toyota', 'Lexus'],
      compatibleModelsText: 'Camry، ES',
      yearFrom: 2015,
      yearTo: 2020,
      hasWarranty: true,
      warrantyDuration: 'THREE_MONTHS',
      compatibleVehicleTypes: ['CAR'],
      status: 'SOLD',
    })
  })
})
