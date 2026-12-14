import React from 'react'
import { render } from '@testing-library/react-native'
import { HomeOperatorsRow, HomeOwnRow, HomePairRow, HomeStripRow, LARGE_IMAGE_HEIGHT } from '../components/rows/HomeFeedRows'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { card, strip } from './fixtures'

const mockCard = jest.fn()
jest.mock('../components/HomeFeedCard', () => {
  const { Text: T } = require('react-native')
  return {
    HomeFeedCard: (p: any) => {
      mockCard(p)
      return <T testID={`card-${p.entityType}:${p.id}`}>{p.id}</T>
    },
    mapHomeCard: (_type: string, c: any) => c,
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

  it('draws a server strip as a slider of micro cards with the swipe hint and no see-all link', async () => {
    const s = strip('strip:1', ['a', 'b', 'c'])
    const r = await render(<HomeStripRow row={{ type: 'strip', key: s.key, strip: s.strip }} />)
    expect(r.getByText('خدمات قريبة منك')).toBeTruthy()
    expect(r.getByText(HOME_FEED_TEXTS.swipeHint)).toBeTruthy()
    expect(r.queryByText('عرض الكل')).toBeNull()
    expect(mockCard).toHaveBeenCalledTimes(3)
    for (const [p] of mockCard.mock.calls) {
      expect(p.size).toBe('micro')
      // Nearby services show each card's place.
      expect(p.showLocation).toBe(true)
    }
  })

  it('draws "مشغلين معدات" as one slider of strip cards with how many are online', async () => {
    const op = (id: string, isOnline: boolean) => ({ ...card(id, 'small', 'OPERATOR'), card: { id, isOnline } })
    const r = await render(
      <HomeOperatorsRow row={{ type: 'operators', key: 'operators:OPERATOR:o1', items: [op('o1', true), op('o2', false), op('o3', true)] }} />,
    )
    expect(r.getByText(HOME_FEED_TEXTS.operatorsTitle)).toBeTruthy()
    expect(r.getByText(HOME_FEED_TEXTS.operatorsOnline(2))).toBeTruthy()
    expect(mockCard).toHaveBeenCalledTimes(3)
    for (const [p] of mockCard.mock.calls) expect(p.operatorLayout).toBe('strip')
  })

  it('shows no online count when nobody is online', async () => {
    const r = await render(
      <HomeOperatorsRow row={{ type: 'operators', key: 'operators:x', items: [{ ...card('o1', 'small', 'OPERATOR'), card: { id: 'o1' } }] }} />,
    )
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

  it('keeps an operator in its own row card under the same line (G3)', async () => {
    await render(<HomeOwnRow row={{ type: 'own', key: 'own:OPERATOR:o1', item: card('o1', 'large', 'OPERATOR') }} />)
    expect(mockCard.mock.calls[0][0]).toMatchObject({ entityType: 'OPERATOR', size: 'large', imageHeight: undefined })
  })
})
