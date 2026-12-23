import { favoriteKey } from './favoriteKey'

it('names a favourite the way the server does: "<TYPE>:<id>"', () => {
  expect(favoriteKey('BUS_LISTING', 'bus-1')).toBe('BUS_LISTING:bus-1')
})
