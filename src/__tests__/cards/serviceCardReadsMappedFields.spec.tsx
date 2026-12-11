/**
 * The services card shows what mapServiceToCard put on the flat card item. It does not go back to
 * the server row in `item.raw` for the provider, service type, home service, hours or the top price.
 *
 * Each case renders the mapper output twice: once as the app hands it today, and once with
 * `raw` taken away. Both must hand ListingCardBase exactly the same props.
 */
import React from 'react'
import { capture, noop } from '../helpers/cardContractCapture'
import { ServiceCard } from '../../components/services/ServiceCard'
import { mapServiceToCard } from '../../utils/mappers'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('../../components/ui/ListingCardBase', () => ({
  ListingCardBase: require('../helpers/cardContractCapture').ListingCardBaseStub,
}))

const muscat = { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }
const owner = { id: 'u1', username: 'garage_one', isVerified: true }
const apiImages = [{ id: 'i0', url: 'https://img.test/0.jpg', order: 0 }]

/** A car service row as the backend sends it: Decimal prices arrive as strings. */
const rangeRow = {
  id: 's1', title: 'صيانة دورية', serviceType: 'MAINTENANCE', providerType: 'WORKSHOP',
  providerName: 'ورشة النور', priceFrom: '10.00', priceTo: '40.00', currency: 'OMR', isHomeService: true,
  workingHoursOpen: '08:00', workingHoursClose: '18:00', workingDays: ['SUN'], status: 'ACTIVE',
  governorateRef: muscat, images: apiImages, user: owner,
}
const upToRow = {
  ...rangeRow, id: 's2', priceFrom: null, priceTo: '25.00', isHomeService: false, providerType: 'INDIVIDUAL',
  workingHoursOpen: null, workingHoursClose: null,
}

const withoutRaw = (item: UnifiedCardItem): UnifiedCardItem => ({ ...item, raw: undefined })
type Captured = {
  priceLabel: string
  shareMessage: string
  pills: { key: string; label: string }[]
  badges: { key: string; label: string }[]
}

describe('ServiceCard reads the mapped item, not item.raw', () => {
  it.each([
    ['price range with home service', rangeRow],
    ['"up to" price', upToRow],
  ] as const)('%s: same props with and without raw', async (_name, row) => {
    const mapped = mapServiceToCard(row)
    const withRaw = await capture(<ServiceCard item={mapped} onPress={noop} fullWidth />)
    const flatOnly = await capture(<ServiceCard item={withoutRaw(mapped)} onPress={noop} fullWidth />)
    expect(flatOnly).toEqual(withRaw)
  })

  it('shows the open state, type, provider type and price range from the mapped item', async () => {
    // 2026-12-13 is a Sunday; 10:00 in Muscat is inside 08:00 - 18:00 and 'SUN' is a working day.
    jest.useFakeTimers({ now: new Date('2026-12-13T10:00:00+04:00') })
    try {
      const { props } = await capture(<ServiceCard item={withoutRaw(mapServiceToCard(rangeRow))} onPress={noop} />)
      const p = props as Captured
      expect(p.priceLabel).toBe('10 - 40 ر.ع')
      expect(p.pills.map((x) => x.key)).toEqual(['openNow', 'type', 'providerType'])
      expect(p.pills.map((x) => x.label)).toEqual(['متاح الآن', 'صيانة وميكانيكا', 'ورشة'])
      expect(p.badges.map((b) => b.key)).toEqual(['home'])
      expect(p.shareMessage).toContain('المزود: ورشة النور')
    } finally {
      jest.useRealTimers()
    }
  })

  it('shows "closed now" outside the hours', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-13T19:00:00+04:00') })
    try {
      const { props } = await capture(<ServiceCard item={withoutRaw(mapServiceToCard(rangeRow))} onPress={noop} />)
      expect((props as Captured).pills[0]).toMatchObject({ key: 'closedNow', label: 'مغلق الآن' })
    } finally {
      jest.useRealTimers()
    }
  })

  it('shows "up to" from the mapped item when there is no lowest price', async () => {
    const { props } = await capture(<ServiceCard item={withoutRaw(mapServiceToCard(upToRow))} onPress={noop} />)
    const p = props as Captured
    expect(p.priceLabel).toBe('حتى 25 ر.ع')
    expect(p.badges.map((b) => b.key)).toEqual([])
    // No hours, so the card cannot tell open or closed and shows no open-state pill.
    expect(p.pills.map((x) => x.key)).toEqual(['type', 'providerType'])
  })
})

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
