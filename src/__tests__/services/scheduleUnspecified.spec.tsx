import { getCardModel } from '../../components/cards/model/cardModel'
import { mapServiceToCard } from '../../utils/mappers'

describe('a service with an unsaid schedule (Decision d6, D-233)', () => {
  it.each([
    ['no hours and no days', { workingHoursOpen: null, workingHoursClose: null, workingDays: [] }],
    ['hours with no days', { workingHoursOpen: '08:00', workingHoursClose: '18:00', workingDays: [] }],
  ])('the card does not say that a service with %s is open', (_case, schedule) => {
    expect(getCardModel(mapServiceToCard({ id: 'srv-1', ...schedule })).mark).toBeNull()
  })
})
