import React from 'react'
import { StyleSheet, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { FEATURED_CARD_WIDTH } from '../../../components/cards/featuredCardLayout'
import { BrandsBlock } from '../components/blocks/BrandsBlock'
import { ListingStrip } from '../components/blocks/ListingStrip'
import { OperatorsBlock } from '../components/blocks/OperatorsBlock'
import { OwnListingBanner } from '../components/list/OwnListingBanner'
import { pickHomeBrands } from '../utils/homeBrands'
import { brand, carBrand, listing } from './fixtures'

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useRouter: () => ({ push: jest.fn() }) }))

// The real list and the real cards. No phone lays the row out here, so the list is told what one would have measured.
jest.mock('@shopify/flash-list/dist/recyclerview/utils/measureLayout', () => ({
  ...jest.requireActual<object>('@shopify/flash-list/dist/recyclerview/utils/measureLayout'),
  measureParentSize: () => ({ width: 430, height: 300 }),
  measureFirstChildLayout: () => ({ x: 16, y: 0, width: 0, height: 0 }),
  measureItemLayout: () => ({ x: 0, y: 0, width: 200, height: 290 }),
}))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(() => new Promise(() => undefined)) } }))

/** What is drawn on a card is read out as one label, so its parts are hidden from screen readers. */
const HIDDEN = { includeHiddenElements: true }

let client: QueryClient
const draw = (block: React.ReactElement) => render(<QueryClientProvider client={client}>{block}</QueryClientProvider>)

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient()
})
afterEach(() => client.clear())

const widthOf = (card: { props: { style?: StyleProp<ViewStyle> } }) => StyleSheet.flatten(card.props.style)?.width

describe.each([
  ['quickPicks', 'اختيارات سريعة', 'اختيار سريع', 2],
  ['nearbyServices', 'قريب منك', 'خدمة متنقلة', 0],
] as const)('%s', (strip, title, mark, lights) => {
  const items = ['a', 'b'].map((id) => ({ ...listing(id, 'SERVICE'), card: { id, title: `t${id}`, isHomeService: true } }))
  const show = () => draw(<ListingStrip row={{ type: 'strip', key: `strip:${strip}`, strip, items }} />)

  it(`stands under «${title}» in cards of one size and one edge, and only a quick pick says so and has a light`, async () => {
    await show()
    expect(screen.getByText(title)).toBeTruthy()
    // These two have no page of their own to see all of.
    expect(screen.queryByTestId('home-see-all')).toBeNull()
    for (const name of ['ta', 'tb']) expect(screen.getByText(name, HIDDEN)).toBeTruthy()
    expect(screen.getAllByTestId('listing-card').map(widthOf)).toEqual([FEATURED_CARD_WIDTH, FEATURED_CARD_WIDTH])
    expect(screen.getAllByTestId('card-featured-edge')).toHaveLength(2)
    expect(screen.queryAllByTestId('card-featured-edge-light')).toHaveLength(lights)
    expect(screen.getAllByText(mark, HIDDEN)).toHaveLength(2)
  })

  it('opens a listing that knows it was opened from a part of the home', async () => {
    await show()
    await fireEvent.press(screen.getAllByTestId('listing-card-open')[1])
    expect(router.push).toHaveBeenCalledWith({ pathname: '/services/[id]', params: { id: 'b', via: 'home_strip' } })
  })
})

describe('the operators', () => {
  const items = [listing('o1', 'OPERATOR'), listing('o2', 'OPERATOR')]
  const show = (online: number) => draw(<OperatorsBlock row={{ type: 'operators', key: 'operators', items, online }} />)

  it('leave a part of the next one on the screen, and the row stops at the start of each', async () => {
    const { width } = (await renderHook(() => useWindowDimensions())).result.current
    await show(0)
    const [slide] = screen.getAllByTestId('home-operator-slide')
    const slideWidth = slide.props.style.width
    expect(slideWidth).toBeGreaterThan(width * 0.7)
    expect(slideWidth).toBeLessThan(width - 16)
    expect(screen.getByTestId('card-row').props.snapToInterval).toBe(slideWidth + 10)
  })

  it('stand on the operator card, which opens from a part of the home', async () => {
    await show(0)
    expect(screen.getAllByTestId('operator-card')).toHaveLength(2)
    await fireEvent.press(screen.getAllByTestId('operator-card-open')[0])
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/operators/[id]', params: { id: 'o1', via: 'home_strip' } })
  })

  it('say how many are online only when someone is', async () => {
    const view = await show(5)
    expect(screen.getByText('5 متصلين الآن')).toBeTruthy()
    await view.unmount()
    const one = await show(1)
    expect(screen.getByText('1 متصل الآن')).toBeTruthy()
    await one.unmount()
    await show(0)
    expect(screen.queryByTestId('home-operators-online')).toBeNull()
  })

  it('open their page from «عرض الكل»', async () => {
    await show(0)
    await fireEvent.press(screen.getByRole('button', { name: 'عرض الكل: مشغلين معدات' }))
    expect(router.push).toHaveBeenCalledWith('/equipment/operators/browse')
  })
})

describe('the brands', () => {
  it('are the ones the server knows, in the order of the home', () => {
    expect(pickHomeBrands(['kia', 'tesla', 'toyota'].map(carBrand)).map(({ brand: { slug } }) => slug)).toEqual(['toyota', 'kia'])
  })

  it('open the cars page on the brand, or on all of them', async () => {
    const toyota = brand('toyota')
    const named = { ...toyota, brand: { ...toyota.brand, name: 'Toyota', nameAr: 'تويوتا' } }
    await render(<BrandsBlock row={{ type: 'brands', key: 'brands', brands: [named] }} />)

    await fireEvent.press(screen.getByRole('button', { name: 'تويوتا' }))
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/cars/browse',
      params: { brandId: 'brand-toyota', make: 'Toyota' },
    })
    await fireEvent.press(screen.getByRole('button', { name: 'عرض الكل: ماركات السيارات' }))
    expect(router.push).toHaveBeenLastCalledWith('/cars/browse')
  })
})

it('tells the owner that their listing is up, and opens it', async () => {
  const mine = { ...listing('9'), card: { id: '9', title: 'كامري', governorate: 'OM_MUS' } }
  await render(<OwnListingBanner listing={mine} />)
  expect(screen.getByText('إعلانك اتنشر بنجاح!')).toBeTruthy()
  expect(screen.getByText('كامري • مسقط')).toBeTruthy()
  await fireEvent.press(screen.getByRole('button', { name: 'عرض: كامري' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/cars/[id]', params: { id: '9' } })
})
