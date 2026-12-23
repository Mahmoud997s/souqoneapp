import React from 'react'
import { AxiosError, AxiosHeaders } from 'axios'
import { StyleSheet } from 'react-native'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import { axiosOk } from '../../../__tests__/helpers/typedFixtures'
import { busesApi } from '../../../api/buses'
import { equipmentApi } from '../../../api/equipment'
import { favoritesApi } from '../../../api/favorites'
import { listingsApi } from '../../../api/listings'
import { partsApi } from '../../../api/parts'
import { servicesApi } from '../../../api/services'
import type { SimilarSection } from '../../../hooks/listing-detail/useSimilarCards'
import { getCardModel } from '../../cards/model/cardModel'
import { SimilarListings } from '../SimilarListings'

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
jest.mock('../../../api/listings', () => ({ listingsApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/buses', () => ({ busesApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/equipment', () => ({ equipmentApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/parts', () => ({ partsApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/services', () => ({ servicesApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn() } }))
// The real rules, counted: a card asks for its model once each time it is drawn.
jest.mock('../../cards/model/cardModel', () => {
  const actual = jest.requireActual('../../cards/model/cardModel')
  return { ...actual, getCardModel: jest.fn(actual.getCardModel) }
})

/** A card reads itself out as one label, so its words are hidden from screen readers. */
const HIDDEN = { includeHiddenElements: true }

const ad = (id: string, changes: object = {}) => ({
  id,
  title: `إعلان ${id}`,
  price: 18000,
  governorateRef: { nameAr: 'مسقط' },
  wilayaRef: { nameAr: 'السيب' },
  ...changes,
})

const refusal = (status: number) =>
  new AxiosError('refused', undefined, undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  })

let client: QueryClient
const similar = (section: SimilarSection = 'car') => (
  <QueryClientProvider client={client}>
    <SimilarListings section={section} id="ad-1" />
  </QueryClientProvider>
)

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  jest.mocked(favoritesApi.ids).mockResolvedValue(axiosOk([]))
})
afterEach(() => client.clear())

describe('SimilarListings', () => {
  it.each<[SimilarSection, { getSimilar: (id: string) => Promise<unknown> }, object, string, string]>([
    ['car', listingsApi, {}, '18,000 ر.ع', '/cars/[id]'],
    ['bus', busesApi, { dealType: 'RENTAL', dailyPrice: 45 }, '45 ر.ع / يوم', '/buses/[id]'],
    ['equipment', equipmentApi, {}, '18,000 ر.ع', '/equipment/[id]'],
    ['part', partsApi, { price: '50' }, '50 ر.ع', '/parts/[id]'],
    ['service', servicesApi, { price: undefined, priceFrom: 20, priceTo: 40 }, '20 - 40 ر.ع', '/services/[id]'],
  ])('shows the ads like a %s on their own cards, each opening its page', async (section, api, changes, price, pathname) => {
    jest.mocked(api.getSimilar).mockResolvedValue({ data: [ad('two', changes)] })
    await render(similar(section))

    expect(await screen.findByText(price, HIDDEN)).toBeTruthy()
    expect(api.getSimilar).toHaveBeenCalledWith('ad-1')
    await fireEvent.press(screen.getByTestId('listing-card-open'))
    expect(router.push).toHaveBeenCalledWith({ pathname, params: { id: 'two' } })
  })

  it('puts them two by two, and an odd last one keeps its half', async () => {
    jest.mocked(listingsApi.getSimilar).mockResolvedValue(axiosOk([ad('two'), ad('three'), ad('four')] as never))
    await render(similar())
    await waitFor(() => expect(screen.getAllByTestId('listing-card')).toHaveLength(3))

    const rowOf = (index: number) => screen.getAllByTestId('listing-card')[index].parent
    expect(rowOf(0)).toBe(rowOf(1))
    expect(rowOf(2)).not.toBe(rowOf(0))
    // The last card shares its row with an empty half.
    expect(rowOf(2)?.children).toHaveLength(2)
    expect(StyleSheet.flatten(rowOf(2)?.props.style).flexDirection).toBe('row')
  })

  it('shows the shape of the cards while it loads', async () => {
    jest.mocked(listingsApi.getSimilar).mockReturnValue(new Promise(() => undefined))
    await render(similar())
    expect(screen.getByText('إعلانات مشابهة')).toBeTruthy()
    expect(screen.getAllByTestId('small-card-skeleton')).toHaveLength(4)
  })

  it.each([
    ['there is none', () => Promise.resolve(axiosOk([]))],
    ['the ad itself is no longer public', () => Promise.reject(refusal(404))],
  ])('takes no room when %s', async (_case, answer) => {
    jest.mocked(listingsApi.getSimilar).mockImplementation(answer)
    await render(similar())
    await waitFor(() => expect(screen.queryByTestId('similar-listings')).toBeNull())
  })

  it('says it failed, and tries again when asked', async () => {
    jest.mocked(listingsApi.getSimilar).mockRejectedValueOnce(refusal(500))
    await render(similar())
    const retry = await screen.findByRole('button', { name: 'إعادة المحاولة' })

    jest.mocked(listingsApi.getSimilar).mockResolvedValueOnce(axiosOk([ad('two')] as never))
    await fireEvent.press(retry)
    expect(await screen.findByText('إعلان two', HIDDEN)).toBeTruthy()
    expect(screen.queryByText('إعادة المحاولة')).toBeNull()
  })

  it('does not draw its cards again with the page', async () => {
    jest.mocked(listingsApi.getSimilar).mockResolvedValue(axiosOk([ad('two')] as never))
    const view = await render(similar())
    await screen.findByTestId('listing-card')
    const drawn = jest.mocked(getCardModel).mock.calls.length

    await view.rerender(similar())
    expect(getCardModel).toHaveBeenCalledTimes(drawn)
  })
})
