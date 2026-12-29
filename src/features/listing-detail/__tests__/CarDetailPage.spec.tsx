import React from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { chatApi } from '../../../api/chat'
import { contactApi } from '../../../api/contact'
import { favoritesApi } from '../../../api/favorites'
import { listingsApi } from '../../../api/listings'
import { reviewsApi } from '../../../api/reviews'
import { brandHeaderHeight } from '../../../components/navigation/BrandHeader'
import { trackFeedEvent } from '../../home/events/feedEventsQueue'
import { useAuthStore } from '../../../store/authStore'
import { useCarWizardStore } from '../../../store/carWizardStore'
import { rememberCardPreview } from '../../../store/cardPreviewStore'
import { useToastStore } from '../../../store/toastStore'
import { CarDetailPage } from '../pages/CarDetailPage'
import { carRow, SELLER_ID } from './carFixture'
import type { CarDetailApi } from '../../../types/carDetailApi.types'

const mockPush = jest.fn()
const mockBack = jest.fn()
let mockIsFocused = true
jest.mock('expo-router', () => ({
  useIsFocused: () => mockIsFocused,
  useRouter: () => ({ push: mockPush, back: mockBack, canGoBack: () => true }),
  router: { push: jest.fn() },
}))
jest.mock('../../home/events/feedEventsQueue', () => ({ trackFeedEvent: jest.fn() }))

jest.mock('../../../api/listings', () => ({
  listingsApi: { getById: jest.fn(), getSimilar: jest.fn(), getAll: jest.fn(), updateStatus: jest.fn(), remove: jest.fn() },
}))
jest.mock('../../../api/contact', () => ({ contactApi: { getContact: jest.fn() } }))
jest.mock('../../../api/chat', () => ({ chatApi: { createRoom: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn(), getAll: jest.fn() } }))
jest.mock('../../../api/reviews', () => ({ reviewsApi: { getSummary: jest.fn() } }))

/** The real cards, counted each time they are drawn. */
const mockDrawn = jest.fn()
jest.mock('../components/blocks/SummaryBlock', () => {
  const actual = jest.requireActual('../components/blocks/SummaryBlock')
  return { SummaryBlock: (props: object) => (mockDrawn('summary'), actual.SummaryBlock(props)) }
})
jest.mock('../components/blocks/SpecsBlock', () => {
  const actual = jest.requireActual('../components/blocks/SpecsBlock')
  return { SpecsBlock: (props: object) => (mockDrawn('specs'), actual.SpecsBlock(props)) }
})

const answer = (data: unknown) => Promise.resolve({ data }) as never
const failWith = (status?: number) =>
  Promise.reject(
    Object.assign(new Error(status ? 'failed' : 'Network Error'), {
      isAxiosError: true,
      code: status ? 'ERR_BAD_RESPONSE' : 'ERR_NETWORK',
      response: status ? { status, data: {} } : undefined,
    }),
  ) as never

function signIn(id: string | null) {
  useAuthStore.setState({ user: id ? ({ id, phone: '+96890000000' } as never) : null, isLoggedIn: id !== null })
}

let client: QueryClient
async function open(row: CarDetailApi | null = carRow()) {
  if (row) jest.mocked(listingsApi.getById).mockImplementation(() => answer(row))
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  return render(
    <QueryClientProvider client={client}>
      <CarDetailPage id="car-1" />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  signIn('buyer-1')
  jest.mocked(listingsApi.getSimilar).mockImplementation(() => answer([]))
  jest.mocked(listingsApi.getAll).mockImplementation(() => answer({ items: [{ id: 'car-9', title: 'سيارة أخرى' }] }))
  jest.mocked(favoritesApi.ids).mockImplementation(() => answer([]))
  jest.mocked(favoritesApi.add).mockImplementation(() => answer({ favorited: true }))
  jest.mocked(reviewsApi.getSummary).mockImplementation(() => answer({ averageRating: 4.8, reviewCount: 24 }))
  jest.mocked(contactApi.getContact).mockImplementation(() => answer({ phone: '+968 9123 4567', whatsappNumber: null }))
  jest.spyOn(Linking, 'openURL').mockImplementation(() => Promise.resolve())
})

afterEach(() => client.clear())

describe('the page of a car: states', () => {
  it('shows what the pressed card showed while the ad is read', async () => {
    rememberCardPreview({ id: 'car-1', title: 'من الكارت', priceLabel: '45 ر.ع' })
    jest.mocked(listingsApi.getById).mockImplementation(() => new Promise(() => undefined) as never)
    await open(null)
    expect(screen.getByTestId('detail-loading')).toBeTruthy()
    expect(screen.getByText('من الكارت')).toBeTruthy()
    expect(screen.getByText('45 ر.ع')).toBeTruthy()
  })

  it('shows the loading page alone when no card was pressed', async () => {
    rememberCardPreview({ id: 'another-ad', title: 'إعلان آخر', priceLabel: '9 ر.ع' })
    jest.mocked(listingsApi.getById).mockImplementation(() => new Promise(() => undefined) as never)
    await open(null)
    expect(screen.getByTestId('detail-loading')).toBeTruthy()
    expect(screen.queryByText('إعلان آخر')).toBeNull()
  })

  it('warns on the page about an ad posted long ago', async () => {
    await open(carRow({ createdAt: '2025-01-01T00:00:00.000Z' }))
    expect(await screen.findByTestId('detail-notice-warning')).toBeTruthy()
  })

  it('offers other ads and the section when the ad is gone', async () => {
    jest.mocked(listingsApi.getById).mockImplementation(() => failWith(404))
    await open(null)
    expect(await screen.findByText('الإعلان غير متاح حالياً')).toBeTruthy()
    expect(await screen.findByText('قد يهمك أيضاً')).toBeTruthy()
    expect(screen.getByText('ربما أُغلق الإعلان أو حذفه صاحبه. شاهد أحدث الإعلانات بالأسفل.')).toBeTruthy()
    await fireEvent.press(screen.getByTestId('detail-browse'))
    expect(mockPush).toHaveBeenCalledWith('/cars/browse')
  })

  it('promises nothing under a gone ad when there are no others to show', async () => {
    jest.mocked(listingsApi.getById).mockImplementation(() => failWith(404))
    jest.mocked(listingsApi.getAll).mockImplementation(() => answer({ items: [] }))
    await open(null)
    expect(await screen.findByText('ربما أُغلق الإعلان أو حذفه صاحبه.')).toBeTruthy()
    await waitFor(() => expect(client.isFetching()).toBe(0))
    expect(screen.queryByTestId('detail-suggestions')).toBeNull()
    expect(screen.getByText('ربما أُغلق الإعلان أو حذفه صاحبه.')).toBeTruthy()
  })

  it('treats an ad that is not for this reader as gone', async () => {
    await open(carRow({ status: 'ARCHIVED' }))
    expect(await screen.findByTestId('detail-state-notFound')).toBeTruthy()
  })

  it('reads the ad again after the network was lost', async () => {
    jest.mocked(listingsApi.getById).mockImplementationOnce(() => failWith())
    await open(null)
    expect(await screen.findByTestId('detail-state-offline')).toBeTruthy()
    expect(screen.queryByTestId('detail-support')).toBeNull()
    jest.mocked(listingsApi.getById).mockImplementation(() => answer(carRow()))
    await fireEvent.press(screen.getByTestId('detail-retry'))
    expect(await screen.findByTestId('detail-summary')).toBeTruthy()
  })

  it('offers support too when the server failed', async () => {
    jest.mocked(listingsApi.getById).mockImplementation(() => failWith(500))
    await open(null)
    expect(await screen.findByTestId('detail-state-serverError')).toBeTruthy()
    expect(screen.getByTestId('detail-support')).toBeTruthy()
  })

  it('keeps the ad on screen with a banner when reading it again fails', async () => {
    await open()
    await screen.findByTestId('detail-summary')
    jest.mocked(listingsApi.getById).mockImplementation(() => failWith(500))
    await act(async () => {
      await client.refetchQueries({ queryKey: ['listing', 'car-1'] })
    })
    const banner = await screen.findByTestId('detail-stale-banner-wrapper')
    expect(screen.getByTestId('detail-summary')).toBeTruthy()
    // It stays under the header while the page scrolls below it.
    expect(within(screen.getByTestId('detail-scroll')).queryByTestId('stale-data-banner')).toBeNull()
    expect(StyleSheet.flatten(banner.props.style)).toMatchObject({ position: 'absolute', top: brandHeaderHeight(0) })
  })

  it('shows a request without photos or description with its own top and no empty card', async () => {
    await open(carRow({ dealType: 'WANTED', images: [], description: '', dailyPrice: null, monthlyPrice: null } as Partial<CarDetailApi>))
    expect(await screen.findByTestId('detail-request-hero')).toBeTruthy()
    expect(screen.queryByTestId('detail-description')).toBeNull()
  })
})

describe('the page of a car: a visitor', () => {
  it('reads the number only when asked, then calls it', async () => {
    await open()
    await screen.findByTestId('detail-seller')
    expect(contactApi.getContact).not.toHaveBeenCalled()
    await fireEvent.press(screen.getByTestId('btn-reveal-phone'))
    await fireEvent.press(await screen.findByTestId('btn-call-revealed'))
    expect(contactApi.getContact).toHaveBeenCalledTimes(1)
    expect(contactApi.getContact).toHaveBeenCalledWith('LISTING', 'car-1')
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith('tel:+96891234567'))
  })

  it.each([
    ['btn-contact-call', 'tel:+96891234567'],
    ['btn-contact-whatsapp', `whatsapp://send?phone=+96899887766&text=${encodeURIComponent('مرحباً، بخصوص إعلانك: تويوتا لاندكروزر 2024')}`],
  ])('%s opens the outside app with the seller number', async (button, url) => {
    jest.mocked(contactApi.getContact).mockImplementation(() => answer({ phone: '+968 9123 4567', whatsappNumber: '+968 9988 7766' }))
    await open()
    await fireEvent.press(await screen.findByTestId(button))
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith(url))
  })

  it('starts a chat about this ad', async () => {
    jest.mocked(chatApi.createRoom).mockImplementation(() => answer({ id: 'room-1' }))
    await open()
    await fireEvent.press(await screen.findByTestId('btn-contact-chat'))
    await waitFor(() => expect(chatApi.createRoom).toHaveBeenCalledWith({ entityType: 'LISTING', entityId: 'car-1' }))
  })

  it('says why the number could not be read', async () => {
    jest.mocked(contactApi.getContact).mockImplementation(() => failWith(500))
    await open()
    await fireEvent.press(await screen.findByTestId('btn-reveal-phone'))
    await waitFor(() => expect(useToastStore.getState().current?.kind).toBe('error'))
    expect(screen.getByTestId('btn-reveal-phone')).toBeTruthy()
  })

  it('asks a guest to sign in before a number or a call', async () => {
    signIn(null)
    await open()
    expect(await screen.findByText('سجّل الدخول لعرض الرقم')).toBeTruthy()
    expect(within(screen.getByLabelText('سجّل الدخول للاتصال')).getByText('اتصال')).toBeTruthy()
    for (const button of ['btn-reveal-phone', 'btn-contact-whatsapp', 'btn-contact-call']) {
      mockPush.mockClear()
      await fireEvent.press(screen.getByTestId(button))
      expect(mockPush).toHaveBeenCalledWith('/(auth)/login?redirect=%2Fcars%2Fcar-1')
    }
    expect(contactApi.getContact).not.toHaveBeenCalled()
  })

  it('offers only other ads on a sold car', async () => {
    await open(carRow({ status: 'SOLD' }))
    expect(await screen.findByTestId('detail-closed-bar')).toBeTruthy()
    expect(screen.queryByTestId('btn-contact-chat')).toBeNull()
    expect(screen.queryByTestId('btn-reveal-phone')).toBeNull()
    await fireEvent.press(screen.getByTestId('btn-closed-browse'))
    expect(mockPush).toHaveBeenCalledWith('/cars/browse')
  })

  it('opens the seller and the reviews from their cards', async () => {
    await open()
    await fireEvent.press(await screen.findByTestId('btn-seller-profile'))
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/profile/[userId]', params: { userId: SELLER_ID } })
    await fireEvent.press(await screen.findByTestId('btn-rating-summary'))
    expect(mockPush).toHaveBeenCalledWith(`/reviews/${SELLER_ID}?type=USER`)
    await fireEvent.press(screen.getByTestId('btn-rate-seller'))
    expect(mockPush).toHaveBeenCalledWith(`/reviews/${SELLER_ID}?type=USER&write=true`)
    expect(screen.getByTestId('listing-report-btn')).toBeTruthy()
  })

  it('does not draw the ad again when it scrolls, is saved or shows the number', async () => {
    await open()
    await screen.findByTestId('detail-summary')
    await screen.findByTestId('btn-rating-summary')
    const drawn = mockDrawn.mock.calls.length
    await fireEvent.scroll(screen.getByTestId('detail-scroll'), { nativeEvent: { contentOffset: { y: 500 } } })
    await fireEvent.press(screen.getByTestId('nav-favorite-button'))
    await waitFor(() => expect(favoritesApi.add).toHaveBeenCalledWith('LISTING', 'car-1'))
    await fireEvent.press(screen.getByTestId('btn-reveal-phone'))
    await screen.findByTestId('btn-call-revealed')
    expect(mockDrawn).toHaveBeenCalledTimes(drawn)
  })
})

describe('the page of a car: its owner', () => {
  it('has the owner buttons and nothing meant for a visitor', async () => {
    signIn(SELLER_ID)
    await open()
    expect(await screen.findByTestId('detail-owner-bar')).toBeTruthy()
    for (const hidden of ['detail-seller', 'btn-contact-chat', 'listing-report-btn', 'nav-favorite-button', 'btn-rate-seller']) {
      expect(screen.queryByTestId(hidden)).toBeNull()
    }
    expect(screen.getByTestId('btn-owner-edit')).toBeTruthy()
    expect(screen.getByTestId('btn-owner-delete')).toBeTruthy()
  })

  it('fills the wizard from the row and opens it when the owner presses edit', async () => {
    signIn(SELLER_ID)
    await open()
    await fireEvent.press(await screen.findByTestId('btn-owner-edit'))
    expect(useCarWizardStore.getState().formData).toMatchObject({
      editMode: true,
      editListingId: 'car-1',
      title: 'تويوتا لاندكروزر 2024',
      dailyPrice: '45',
    })
    expect(mockPush).toHaveBeenCalledWith('/cars/new')
  })
})

describe('the page of a car: which similar ads were seen', () => {
  /** Where each measured view stands on the screen: x, y, width, height. */
  let rects: Record<string, [number, number, number, number]>
  const headerBottom = brandHeaderHeight(0)
  const onScreen: [number, number, number, number] = [400, 400, 280, 250]
  const belowTheBar: [number, number, number, number] = [400, 900, 280, 250]

  const similar = (servingId?: string) =>
    ['car-2', 'car-3', 'car-4'].map((id) => ({ id, title: id, price: 100, similarity: 'close', servingId }))

  const scroll = async (event: 'scrollBeginDrag' | 'scrollEndDrag') => fireEvent(screen.getByTestId('detail-scroll'), event)
  const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms))
  const seen = () => jest.mocked(trackFeedEvent).mock.calls.map(([event]) => event)
  const impression = (entityId: string, position: number) => ({
    type: 'impression',
    entityType: 'CAR',
    entityId,
    source: 'similar',
    servingId: 'serving-0001',
    position,
  })

  async function openWithSimilar(rows = similar('serving-0001')) {
    jest.mocked(listingsApi.getSimilar).mockImplementation(() => answer(rows))
    await open()
    await screen.findByTestId('detail-similar')
  }

  let measure: jest.SpyInstance

  beforeEach(() => {
    jest.useFakeTimers()
    mockIsFocused = true
    rects = { 'detail-shown': [0, 0, 750, 800] }
    measure = jest
      .spyOn(View.prototype as unknown as { measureInWindow: (done: (...rect: number[]) => void) => void }, 'measureInWindow')
      .mockImplementation(function (this: { props: { testID?: string } }, done) {
        const rect = rects[this.props.testID ?? '']
        if (rect) done(...rect)
      })
  })

  // The page is taken down while its timers are still the fake ones, or React waits for them for ever.
  afterEach(async () => {
    await cleanup()
    jest.useRealTimers()
    measure.mockRestore()
  })

  it('counts a card once half of it has stayed on screen for a second, and only once', async () => {
    rects['detail-similar-seen-0'] = belowTheBar
    rects['detail-similar-seen-1'] = belowTheBar
    rects['detail-similar-seen-2'] = belowTheBar
    await openWithSimilar()
    await wait(1000)
    expect(seen()).toEqual([])

    // The page is scrolled down to the row: one card in full, one mostly off the side, one half under the header.
    rects['detail-similar-seen-0'] = onScreen
    rects['detail-similar-seen-1'] = [-200, 400, 280, 250]
    rects['detail-similar-seen-2'] = [400, headerBottom - 125, 280, 250]
    await scroll('scrollEndDrag')
    await wait(999)
    expect(seen()).toEqual([])
    await wait(1)
    expect(seen()).toEqual([impression('car-2', 0), impression('car-4', 2)])

    await scroll('scrollEndDrag')
    await wait(1000)
    expect(seen()).toHaveLength(2)
  })

  it('does not count a card the page scrolled past', async () => {
    rects['detail-similar-seen-0'] = onScreen
    await openWithSimilar()
    await wait(500)
    await scroll('scrollBeginDrag')
    await wait(5000)
    expect(seen()).toEqual([])
  })

  it('counts nothing while another page is in front', async () => {
    mockIsFocused = false
    rects['detail-similar-seen-0'] = onScreen
    await openWithSimilar()
    await scroll('scrollEndDrag')
    await wait(5000)
    expect(seen()).toEqual([])
  })

  // A server that does not count the row gives no serving, and would refuse the whole batch of events.
  it('counts nothing for a row served without a serving', async () => {
    rects['detail-similar-seen-0'] = onScreen
    await openWithSimilar(similar())
    await scroll('scrollEndDrag')
    await wait(5000)
    expect(seen()).toEqual([])
  })
})
