import { mapServiceToCard } from '../../utils/mappers'

/** A car service row as the backend sends it: Decimal prices arrive as strings. */
const rangeRow = {
  id: 's1', title: 'صيانة دورية', serviceType: 'MAINTENANCE', providerType: 'WORKSHOP',
  providerName: 'ورشة النور', priceFrom: '10.00', priceTo: '40.00', currency: 'OMR', isHomeService: true,
  workingHoursOpen: '08:00', workingHoursClose: '18:00', workingDays: ['SUN'], status: 'ACTIVE',
}
describe('mapServiceToCard puts the service details on the flat item', () => {
  it('copies the provider, type, home service, hours, top price and currency', () => {
    expect(mapServiceToCard(rangeRow)).toMatchObject({
      price: 10,
      priceTo: 40,
      currency: 'OMR',
      providerName: 'ورشة النور',
      providerType: 'WORKSHOP',
      serviceType: 'MAINTENANCE',
      isHomeService: true,
      workingHoursOpen: '08:00',
      workingHoursClose: '18:00',
    })
  })

  it('has no hourly unit, since services are priced per job', () => {
    expect(mapServiceToCard(rangeRow).priceLabel).toBeUndefined()
  })
})
