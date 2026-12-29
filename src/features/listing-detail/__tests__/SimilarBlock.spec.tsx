import React from 'react'
import { AxiosError, AxiosHeaders } from 'axios'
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
import type { SimilarSection } from '../data/useSimilarCards'
import { getCardModel } from '../../../components/cards/model/cardModel'
import { SimilarBlock } from '../components/blocks/SimilarBlock'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useRouter: () => ({ push: jest.fn() }),
  router: { push: jest.fn() },
}))
jest.mock('../../../api/listings', () => ({ listingsApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/buses', () => ({ busesApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/equipment', () => ({ equipmentApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/parts', () => ({ partsApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/services', () => ({ servicesApi: { getSimilar: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn() } }))
// The real rules, counted: a card asks for its model once each time it is drawn.
jest.mock('../../../components/cards/model/cardModel', () => {
  const actual = jest.requireActual('../../../components/cards/model/cardModel')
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
    <SimilarBlock section={section} id="ad-1" browseRoute="/cars/browse" />
  </QueryClientProvider>
)

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  jest.mocked(favoritesApi.ids).mockResolvedValue(axiosOk([]))
})
afterEach(() => client.clear())

describe('SimilarBlock', () => {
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

  it.each([
    ['one of them is close', ['close', 'related'], 'إعلانات مشابهة'],
    ['none of them is close', ['related', 'related'], 'إعلانات أخرى من القسم'],
  ])('titles the row by how close its ads are: %s', async (_case, levels, title) => {
    const rows = levels.map((similarity, index) => ad(`n${index}`, { similarity }))
    jest.mocked(listingsApi.getSimilar).mockResolvedValue(axiosOk(rows as never))
    await render(similar())
    expect(await screen.findByRole('header', { name: title })).toBeTruthy()
  })

  it('tells the opened page its place in the row, for its events', async () => {
    const served = { similarity: 'close', servingId: 'serving-0001' }
    jest.mocked(listingsApi.getSimilar).mockResolvedValue(axiosOk([ad('two', served), ad('three', served)] as never))
    await render(similar())
    await screen.findAllByTestId('listing-card')

    await fireEvent.press(screen.getAllByTestId('listing-card-open')[1])
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/cars/[id]',
      params: { id: 'three', via: 'similar', servingId: 'serving-0001', position: '1' },
    })
  })

  it.each([
    ['there is none', () => Promise.resolve(axiosOk([]))],
    ['the ad itself is no longer public', () => Promise.reject(refusal(404))],
    ['they cannot be read: they are only an offer', () => Promise.reject(refusal(500))],
  ])('takes no room when %s', async (_case, answer) => {
    jest.mocked(listingsApi.getSimilar).mockImplementation(answer)
    await render(similar())
    await waitFor(() => expect(client.isFetching()).toBe(0))
    expect(listingsApi.getSimilar).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('detail-similar')).toBeNull()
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
