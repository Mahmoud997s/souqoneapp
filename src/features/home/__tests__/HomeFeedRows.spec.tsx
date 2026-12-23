import React from 'react'
import { Dimensions } from 'react-native'
import { render } from '@testing-library/react-native'
import { HomeOperatorsRow, HomeOwnRow, HomePairRow, HomeStripRow, LARGE_IMAGE_HEIGHT } from '../components/rows/HomeFeedRows'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { card, listing } from './fixtures'

const mockCard = jest.fn()
jest.mock('../components/HomeFeedCard', () => {
  const { Text: T } = require('react-native')
  return {
    HomeFeedCard: (p: any) => {
      mockCard(p)
      return <T testID={`card-${p.entityType}:${p.id}`}>{p.id}</T>
    },
  }
})

beforeEach(() => mockCard.mockClear())

describe('home rows', () => {
  it('draws the large photo at the cards full-width height', () => {
    expect(LARGE_IMAGE_HEIGHT).toBe(180)
  })

  it('draws a pair as two small cards with no fixed photo height', async () => {
    await render(<HomePairRow row={{ type: 'pair', key: 'pair:1', items: [card('1', 'small'), card('2', 'small')] }} />)
    expect(mockCard).toHaveBeenCalledTimes(2)
    for (const [p] of mockCard.mock.calls) {
      expect(p.size).toBe('small')
      expect(p.imageHeight).toBeUndefined()
    }
  })

  it.each([
    ['nearbyServices', 'قريب منك', true],
    ['quickPicks', 'اختيارات سريعة', false],
  ] as const)('draws %s as a slider of micro cards under «%s», and only the nearby ones name their place', async (strip, title, showsPlace) => {
    const items = [listing('a', 'SERVICE'), listing('b', 'SERVICE'), listing('c', 'SERVICE')]
    const r = await render(<HomeStripRow row={{ type: 'strip', key: `strip:${strip}`, strip, items }} />)
    expect(r.getByText(title)).toBeTruthy()
    expect(r.getByText(HOME_FEED_TEXTS.swipeHint)).toBeTruthy()
    expect(r.queryByText('عرض الكل')).toBeNull()
    expect(mockCard.mock.calls.map(([p]) => [p.id, p.size, p.showLocation, p.feedSource])).toEqual([
      ['a', 'micro', showsPlace, 'home_strip'],
      ['b', 'micro', showsPlace, 'home_strip'],
      ['c', 'micro', showsPlace, 'home_strip'],
    ])
  })

  it('draws "مشغلين معدات" as one slider with how many the server says are online, each card 85% of the screen', async () => {
    const items = [listing('o1', 'OPERATOR'), listing('o2', 'OPERATOR')]
    const r = await render(<HomeOperatorsRow row={{ type: 'operators', key: 'operators', items, online: 5 }} />)
    expect(r.getByText(HOME_FEED_TEXTS.modules.operators)).toBeTruthy()
    expect(r.getByText(HOME_FEED_TEXTS.operatorsOnline(5))).toBeTruthy()
    expect(mockCard.mock.calls.map(([p]) => [p.id, p.feedSource])).toEqual([['o1', 'home_strip'], ['o2', 'home_strip']])
    for (const slide of r.getAllByTestId('home-operator-slide')) {
      expect(slide).toHaveStyle({ width: Math.round(Dimensions.get('window').width * 0.85) })
    }
  })

  it('shows no online count when nobody is online', async () => {
    const r = await render(<HomeOperatorsRow row={{ type: 'operators', key: 'operators', items: [listing('o1', 'OPERATOR')], online: 0 }} />)
    expect(r.queryByTestId('home-operators-online')).toBeNull()
  })

  it('draws your new listing as the large card under the line "إعلانك اتنشر" (G3)', async () => {
    const r = await render(<HomeOwnRow row={{ type: 'own', key: 'own:CAR:9', item: card('9', 'large') }} />)
    expect(r.getByTestId('home-row-own')).toBeTruthy()
    expect(HOME_FEED_TEXTS.ownPublished).toBe('إعلانك اتنشر')
    expect(r.getByText(HOME_FEED_TEXTS.ownPublished)).toBeTruthy()
    expect(mockCard).toHaveBeenCalledTimes(1)
    expect(mockCard.mock.calls[0][0]).toMatchObject({ entityType: 'CAR', id: '9', size: 'large', imageHeight: LARGE_IMAGE_HEIGHT })
  })

})
