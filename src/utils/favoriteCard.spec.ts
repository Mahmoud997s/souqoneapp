import { favoriteCard } from './favoriteCard'

describe('the card of a favorite', () => {
  it.each([
    ['LISTING', 'listing', 'LISTING'],
    ['BUS_LISTING', 'busListing', 'BUS_LISTING'],
    ['EQUIPMENT_LISTING', 'equipmentListing', 'EQUIPMENT_LISTING'],
    ['OPERATOR_LISTING', 'operatorListing', 'OPERATOR_LISTING'],
    ['SPARE_PART', 'sparePart', 'SPARE_PART'],
    ['CAR_SERVICE', 'carService', 'CAR_SERVICE'],
  ])('%s is drawn by its own section', (entityType, field, contactEntityType) => {
    const card = favoriteCard({ id: 'f1', entityType, entityId: 'x1', [field]: { id: 'x1', title: 'إعلان' } })
    expect(card).toMatchObject({ id: 'x1', title: 'إعلان', contactEntityType })
  })

  it('reads a listing the server put under its general name', () => {
    expect(favoriteCard({ entityType: 'LISTING', entityId: 'x1', entity: { title: 'كامري' } })).toMatchObject({
      id: 'x1',
      title: 'كامري',
    })
  })

  it.each([
    ['its listing was deleted', { id: 'f1', entityType: 'LISTING', entityId: 'x1' }],
    ['its listing came as null', { entityType: 'BUS_LISTING', entityId: 'x1', busListing: null }],
    ['the app has no such section', { entityType: 'JOB', entityId: 'x1', job: { id: 'x1' } }],
    ['it names no type', { entityId: 'x1', listing: { id: 'x1' } }],
  ])('is none when %s', (_case, favorite) => {
    expect(favoriteCard(favorite)).toBeNull()
  })
})
