import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, fireEvent } from '@testing-library/react-native'
import { router } from 'expo-router'
import { HOME_ROUTE_ENTITY, HomeFeedCard } from '../components/HomeFeedCard'
import { homeCardPhoto, mapHomeCard } from '../utils/homeCardMapping'
import { detailRoute } from '../../../navigation/listingRoutes'
import { homeFeedVia, isOpenedFromHomeFeed } from '../../../navigation/listingSheetTransition'
import { HOME_FEED_ENTITY_TYPES } from '../api/homeFeedTypes'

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
    fireEvent.press(homeView.getByText('كامري'))
    expect(pushMock).toHaveBeenCalledWith({
      pathname: '/cars/[id]',
      params: { id: 'car-77', via: 'home' },
    })
    const homePushed = pushMock.mock.calls[0][0] as { params?: Record<string, unknown> }
    expect(isOpenedFromHomeFeed(homePushed.params)).toBe(true)
    expect(homeFeedVia(homePushed.params)).toBe('home')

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
    fireEvent.press(stripView.getByText('كامري'))
    expect(pushMock).toHaveBeenCalledWith({
      pathname: '/cars/[id]',
      params: { id: 'car-77', via: 'home_strip' },
    })
    const stripPushed = pushMock.mock.calls[0][0] as { params?: Record<string, unknown> }
    expect(isOpenedFromHomeFeed(stripPushed.params)).toBe(true)
    expect(homeFeedVia(stripPushed.params)).toBe('home_strip')
  })

  it('maps each card the server sent once and reuses the result', () => {
    const card = { id: 'c1', title: 'عنوان', price: 100, images: [] }
    const first = mapHomeCard('CAR', card)
    expect(mapHomeCard('CAR', card)).toBe(first)
    expect(mapHomeCard('CAR', { ...card })).not.toBe(first)
  })

  it('finds the first photo a card shows', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/w_400/a.jpg'
    expect(homeCardPhoto('CAR', { id: 'p1', title: 't', images: [{ url }] })).toBe(url)
    expect(homeCardPhoto('OPERATOR', { id: 'o1', title: 't', profileImageUrl: url, images: [] })).toBe(url)
    expect(homeCardPhoto('CAR', { id: 'p2', title: 't', images: [] })).toBeUndefined()
  })
})
