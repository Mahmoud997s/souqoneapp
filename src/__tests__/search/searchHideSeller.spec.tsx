/**
 * Stage 3 card look: search cards hide the seller (only the time shows).
 * Only SearchScreen asks for that; the favorites screen uses the same dispatcher and keeps the seller.
 */
import React from 'react'
import * as fs from 'fs'
import * as path from 'path'
import { render, cleanup } from '@testing-library/react-native'
import { SearchCardDispatcher } from '../../screens/search/components/SearchCardDispatcher'

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }))

const mockSeen: Array<{ card: string; hideSeller: unknown }> = []
function mockCard(name: string) {
  return (props: { hideSeller?: boolean }) => {
    mockSeen.push({ card: name, hideSeller: props.hideSeller })
    return null
  }
}
jest.mock('../../components/cars/CarCard', () => ({ CarCard: mockCard('car') }))
jest.mock('../../components/buses/BusCard', () => ({ BusCard: mockCard('bus') }))
jest.mock('../../components/cards/EquipCard', () => ({ EquipCard: mockCard('equipment') }))
jest.mock('../../components/parts/PartCard', () => ({ PartCard: mockCard('part') }))
jest.mock('../../components/services/ServiceCard', () => ({ ServiceCard: mockCard('service') }))
jest.mock('../../components/cards/OperatorCard', () => ({ OperatorCard: mockCard('operator') }))

const repoRoot = path.resolve(__dirname, '../../..')
const read = (rel: string) => fs.readFileSync(path.join(repoRoot, rel), 'utf8')

describe('search cards hide the seller', () => {
  afterEach(() => {
    cleanup()
    mockSeen.length = 0
  })

  it.each([
    ['listings', 'car'],
    ['buses', 'bus'],
    ['equipment', 'equipment'],
    ['parts', 'part'],
    ['services', 'service'],
  ])('passes hideSeller to the %s card when asked', async (entityType, card) => {
    await render(<SearchCardDispatcher item={{ _entityType: entityType, id: 'x1' }} hideSeller />)
    expect(mockSeen).toEqual([{ card, hideSeller: true }])
  })

  it('defaults to showing the seller', async () => {
    await render(<SearchCardDispatcher item={{ _entityType: 'listings', id: 'x2' }} />)
    expect(mockSeen).toEqual([{ card: 'car', hideSeller: false }])
  })

  it('leaves the operator card as it is (it has no seller row)', async () => {
    await render(<SearchCardDispatcher item={{ _entityType: 'operators', id: 'x3' }} hideSeller />)
    expect(mockSeen).toEqual([{ card: 'operator', hideSeller: undefined }])
  })

  it('SearchScreen asks for it on every card it draws; the favorites screen does not', () => {
    const search = read('src/screens/search/SearchScreen.tsx')
    const uses = search.match(/<SearchCardDispatcher\b[^>]*\/>/g) ?? []
    expect(uses.length).toBeGreaterThan(0)
    for (const use of uses) expect(use).toMatch(/\bhideSeller\b/)

    const favorites = read('app/profile/favorites.tsx')
    expect(favorites).toMatch(/<SearchCardDispatcher\b/)
    expect(favorites).not.toMatch(/hideSeller/)
  })
})
