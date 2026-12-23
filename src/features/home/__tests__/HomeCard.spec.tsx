import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { HomeCard } from '../components/HomeCard'
import { homeCardPhotoUrl, mapHomeCard } from '../utils/homeCardMapping'
import { homeFeedVia } from '../../../navigation/listingSheetTransition'
import { HOME_FEED_ENTITY_TYPES, type HomeFeedListing } from '../api/homeFeedTypes'

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}))

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
afterAll(() => client.clear())

const draw = (listing: HomeFeedListing, size: 'large' | 'featured') =>
  render(
    <QueryClientProvider client={client}>
      <HomeCard listing={listing} size={size} via="home" />
    </QueryClientProvider>,
  )

describe('mapHomeCard', () => {
  it('draws every entity type with its own section mapper', () => {
    for (const t of HOME_FEED_ENTITY_TYPES) {
      const mapped = mapHomeCard(t, { id: `x-${t}`, title: 'عنوان', price: 100, images: [] })
      expect(mapped?.id).toBe(`x-${t}`)
    }
  })

  it('draws nothing for a card it cannot read, instead of crashing the list', () => {
    expect(mapHomeCard('CAR', { title: 'بلا رقم' })).toBeNull()
  })

  it.each([
    ['CAR', '/cars/[id]'],
    ['BUS', '/buses/[id]'],
    ['EQUIPMENT', '/equipment/[id]'],
    ['OPERATOR', '/equipment/operators/[id]'],
    ['PART', '/parts/[id]'],
    ['SERVICE', '/services/[id]'],
  ] as const)('a %s opens its own page, which knows that the home sent the reader', async (entityType, pathname) => {
    await draw({ key: `${entityType}:7`, entityType, id: '7', card: { id: '7', title: 'إعلان' } }, 'large')
    await fireEvent.press(screen.getByTestId(/-card-open$|^operator-card-open$/))
    const params = { id: '7', via: 'home' }
    expect(router.push).toHaveBeenCalledWith({ pathname, params })
    expect(homeFeedVia(params)).toBe('home')
  })

  it('maps each card the server sent once and reuses the result', () => {
    const card = { id: 'c1', title: 'عنوان', price: 100, images: [] }
    const first = mapHomeCard('CAR', card)
    expect(mapHomeCard('CAR', card)).toBe(first)
    expect(mapHomeCard('CAR', { ...card })).not.toBe(first)
  })

  it('names the photo a card shows by the very address the card asks for', async () => {
    const original = 'https://res.cloudinary.com/demo/image/upload/v1/a.jpg'
    const car = { key: 'CAR:p1', entityType: 'CAR' as const, id: 'p1', card: { id: 'p1', title: 'كامري', price: 1, images: [{ url: original }] } }
    const operator = {
      key: 'OPERATOR:o1', entityType: 'OPERATOR' as const, id: 'o1', card: { id: 'o1', title: 'سائق', profileImageUrl: original, images: [] },
    }
    const drawn = async (listing: HomeFeedListing, size: 'large' | 'featured') => {
      const ui = await draw(listing, size)
      const urls = JSON.stringify(ui.toJSON())
      await ui.unmount()
      return urls
    }

    const cases = [
      [car, 'large', 'large', 'w_800'],
      [car, 'featured', 'small', 'w_600'],
      [operator, 'large', 'large', 'w_96'],
    ] as const
    for (const [listing, size, photoSize, width] of cases) {
      const url = homeCardPhotoUrl(listing, photoSize)
      expect(url).toContain(`/${width},`)
      expect(await drawn(listing, size)).toContain(url)
    }
  })

  it('has no photo address for a card without one', () => {
    expect(homeCardPhotoUrl({ key: 'CAR:p2', entityType: 'CAR', id: 'p2', card: { id: 'p2', title: 't', images: [] } }, 'large')).toBeUndefined()
    expect(homeCardPhotoUrl({ key: 'OPERATOR:o2', entityType: 'OPERATOR', id: 'o2', card: { id: 'o2', title: 't' } }, 'small')).toBeUndefined()
  })
})
