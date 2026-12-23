import React from 'react'
import { useWindowDimensions } from 'react-native'
import { fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { BrandsBlock } from '../components/blocks/BrandsBlock'
import { ListingStrip } from '../components/blocks/ListingStrip'
import { OperatorsBlock } from '../components/blocks/OperatorsBlock'
import { OwnListingBanner } from '../components/list/OwnListingBanner'
import { pickHomeBrands } from '../utils/homeBrands'
import { brand, carBrand, listing } from './fixtures'

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }))

// The real list measures itself a moment after the test is over.
jest.mock('@shopify/flash-list', () => {
  const { View } = jest.requireActual('react-native')
  return {
    FlashList: ({ data, renderItem, ...props }: { data: { key: string }[]; renderItem: (of: object) => React.ReactNode }) => (
      <View {...props}>{data.map((item, index) => <View key={item.key}>{renderItem({ item, index })}</View>)}</View>
    ),
  }
})

const mockCard = jest.fn((_props: object) => null)
jest.mock('../components/HomeCard', () => ({ HomeCard: (props: object) => mockCard(props) }))

const cards = () => mockCard.mock.calls.map(([props]) => props)

beforeEach(() => jest.clearAllMocks())

it.each([
  ['quickPicks', 'اختيارات سريعة', 'featured'],
  ['nearbyServices', 'قريب منك', 'row'],
] as const)('draws %s under «%s» as %s cards that open from a part of the home', async (strip, title, size) => {
  const items = [listing('a', 'SERVICE'), listing('b', 'SERVICE')]
  await render(<ListingStrip row={{ type: 'strip', key: `strip:${strip}`, strip, items }} />)
  expect(screen.getByText(title)).toBeTruthy()
  // These two have no page of their own to see all of.
  expect(screen.queryByTestId('home-see-all')).toBeNull()
  expect(cards()).toEqual(items.map((shown) => ({ listing: shown, size, via: 'home_strip' })))
})

describe('the operators', () => {
  const items = [listing('o1', 'OPERATOR'), listing('o2', 'OPERATOR')]
  const show = (online: number) => render(<OperatorsBlock row={{ type: 'operators', key: 'operators', items, online }} />)

  it('leave a part of the next one on the screen, and the row stops at the start of each', async () => {
    const { width } = (await renderHook(() => useWindowDimensions())).result.current
    await show(0)
    const [slide] = screen.getAllByTestId('home-operator-slide')
    const slideWidth = slide.props.style.width
    expect(slideWidth).toBeGreaterThan(width * 0.7)
    expect(slideWidth).toBeLessThan(width - 16)
    expect(screen.getByTestId('card-row').props.snapToInterval).toBe(slideWidth + 10)
  })

  it('say how many are online only when someone is', async () => {
    const view = await show(5)
    expect(screen.getByText('5 متصلين الآن')).toBeTruthy()
    await view.unmount()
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
