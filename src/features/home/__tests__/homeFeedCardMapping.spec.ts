import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, fireEvent } from '@testing-library/react-native'
import { router } from 'expo-router'
import { HOME_ROUTE_ENTITY, HomeFeedCard } from '../components/HomeFeedCard'
import { homeCardPhotoUrl, mapHomeCard } from '../utils/homeCardMapping'
import { detailRoute } from '../../../navigation/listingRoutes'
import { homeFeedVia, isOpenedFromHomeFeed } from '../../../navigation/listingSheetTransition'
import { HOME_FEED_ENTITY_TYPES, type HomeFeedListing } from '../api/homeFeedTypes'

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}))

describe('mapHomeCard', () => {
  it('draws every entity type with its own section mapper', () => {
    for (const t of HOME_FEED_ENTITY_TYPES) {
      const mapped = mapHomeCard(t, { id: `x-${t}`, title: 'عنوان', price: 100, images: [] })
      expect(mapped?.id).toBe(`x-${t}`)
    }
  })

  it('draws nothing for a card it cannot read, instead of crashing the list', () => {
    expect(mapHomeCard('CAR', null as any)).toBeNull()
    expect(mapHomeCard('JOB' as any, { id: '1' })).toBeNull()
  })

  it('opens each type on its own detail page', () => {
    expect(detailRoute(HOME_ROUTE_ENTITY.CAR, '1')).toEqual({ pathname: '/cars/[id]', params: { id: '1' } })
    expect(detailRoute(HOME_ROUTE_ENTITY.BUS, '1')).toEqual({ pathname: '/buses/[id]', params: { id: '1' } })
    expect(detailRoute(HOME_ROUTE_ENTITY.EQUIPMENT, '1')).toEqual({ pathname: '/equipment/[id]', params: { id: '1' } })
    expect(detailRoute(HOME_ROUTE_ENTITY.OPERATOR, '1')).toEqual({ pathname: '/equipment/operators/[id]', params: { id: '1' } })
    expect(detailRoute(HOME_ROUTE_ENTITY.PART, '1')).toEqual({ pathname: '/parts/[id]', params: { id: '1' } })
    expect(detailRoute(HOME_ROUTE_ENTITY.SERVICE, '1')).toEqual({ pathname: '/services/[id]', params: { id: '1' } })
  })

  it('HomeFeedCard pushes with params.via home or home_strip and sheet helpers read it', async () => {
    const pushMock = jest.mocked(router.push)
    pushMock.mockClear()

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const cardData = { id: 'car-77', title: 'كامري', price: 5000, images: [] }
    const homeView = await render(
      React.createElement(
        QueryClientProvider,
        { client: qc },
        React.createElement(HomeFeedCard, { entityType: 'CAR', id: 'car-77', card: cardData, size: 'large' })
      )
    )
    await fireEvent.press(homeView.getByText('كامري'))
    const homeParams = { id: 'car-77', via: 'home' }
    expect(pushMock).toHaveBeenCalledWith({ pathname: '/cars/[id]', params: homeParams })
    expect(isOpenedFromHomeFeed(homeParams)).toBe(true)
    expect(homeFeedVia(homeParams)).toBe('home')

    pushMock.mockClear()
    const stripView = await render(
      React.createElement(
        QueryClientProvider,
        { client: qc },
        React.createElement(HomeFeedCard, {
          entityType: 'CAR',
          id: 'car-77',
          card: cardData,
          size: 'large',
          feedSource: 'home_strip',
        })
      )
    )
    await fireEvent.press(stripView.getByText('كامري'))
    const stripParams = { id: 'car-77', via: 'home_strip' }
    expect(pushMock).toHaveBeenCalledWith({ pathname: '/cars/[id]', params: stripParams })
    expect(isOpenedFromHomeFeed(stripParams)).toBe(true)
    expect(homeFeedVia(stripParams)).toBe('home_strip')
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
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
    const drawn = async (listing: HomeFeedListing, size: 'large' | 'small') => {
      const ui = await render(
        React.createElement(QueryClientProvider, { client }, React.createElement(HomeFeedCard, { ...listing, size })),
      )
      const urls = JSON.stringify(ui.toJSON())
      await ui.unmount()
      return urls
    }

    const cases = [[car, 'large', 'w_800'], [car, 'small', 'w_600'], [operator, 'large', 'w_96']] as const
    for (const [listing, size, width] of cases) {
      const url = homeCardPhotoUrl(listing, size)
      expect(url).toContain(`/${width},`)
      expect(await drawn(listing, size)).toContain(url)
    }
  })

  it('has no photo address for a card without one', () => {
    expect(homeCardPhotoUrl({ key: 'CAR:p2', entityType: 'CAR', id: 'p2', card: { id: 'p2', title: 't', images: [] } }, 'large')).toBeUndefined()
    expect(homeCardPhotoUrl({ key: 'OPERATOR:o2', entityType: 'OPERATOR', id: 'o2', card: { id: 'o2', title: 't' } }, 'small')).toBeUndefined()
  })
})
