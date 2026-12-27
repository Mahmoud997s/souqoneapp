import { AppState, StyleSheet } from 'react-native'
import { router } from 'expo-router'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { onlineManager } from '@tanstack/react-query'
import { Colors } from '../../../constants/colors'
import { toastService } from '../../../store/toastStore'
import { listSpy, measureTop, pullToRefresh, reachEnd, scrollTo } from './browseList'
import { browseServer, countQuestions, failures, listQuestions, resetServer, type ListQuery } from './browseServer'
import { closeClient, drawAgain, firstAd, onDraw, openPage, openPageWithAds } from './openPage'

const mockLink: { params: Record<string, string> } = { params: {} }

jest.mock('../../../api/client', () => ({
  TIMEOUT_LIST_SEARCH_MS: 15_000,
  apiClient: { get: (...ask: [string]) => jest.requireActual('./browseServer').answerGet(...ask) },
}))
jest.mock('@shopify/flash-list', () => jest.requireActual('./browseList').flashListOfViews())
jest.mock('react-native-reanimated', () => {
  const mocked = jest.requireActual('../../../__tests__/helpers/reanimatedOnTestEvents').reanimatedOnTestEvents()
  // The words the search bar writes by itself have a test of their own.
  return { ...mocked, useReducedMotion: () => true }
})
jest.mock('expo-router', () => ({
  ...jest.requireActual('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock(),
  useLocalSearchParams: () => mockLink.params,
}))

Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })

const tap = (testID: string) => fireEvent.press(screen.getByTestId(testID))
/** A tap on what stands in the sheet or the page once its list has come. */
const tapWhenThere = async (testID: string) => fireEvent.press(await screen.findByTestId(testID))
const isOn = (testID: string) => screen.getByTestId(testID).props.accessibilityState.selected
const count = () => screen.getByTestId('browse-count').props.children
/** The filters and the order of a question, without which page it asks for. */
const asked = ({ page: _page, limit: _limit, ...query }: ListQuery = {}) => JSON.parse(JSON.stringify(query))
const lastAsked = () => asked(listQuestions().at(-1))
const waitForQuestion = (query: ListQuery) => waitFor(() => expect(lastAsked()).toEqual(query))
const pass = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms))
/** Between two letters, or two taps. */
const A_MOMENT = 200
/** Long enough for the typing, the count and a stopped scroll to settle. */
const rest = () => pass(1000)
/** What Apple and Google ask of anything that is tapped, in points; Apple's is the smaller. */
const LEAST_TOUCH = 44
/** Its own height, or that of the box it fills. */
const heightOf = (part: ReturnType<typeof screen.getByTestId> | null): number => {
  if (!part) return 0
  const { height } = StyleSheet.flatten(part.props.style) ?? {}
  return typeof height === 'number' ? height : heightOf(part.parent)
}
/** The colour behind it: its own, or that of the box it stands in. */
const groundOf = (testID: string): unknown => {
  let part: ReturnType<typeof screen.getByTestId> | null = screen.getByTestId(testID, { includeHiddenElements: true })
  while (part && !StyleSheet.flatten(part.props.style)?.backgroundColor) part = part.parent
  return StyleSheet.flatten(part?.props.style)?.backgroundColor
}
const toasts = jest.spyOn(toastService, 'show')

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  resetServer()
  mockLink.params = {}
  onlineManager.setOnline(true)
})
afterEach(() => {
  closeClient()
  jest.useRealTimers()
})

describe('the page as it opens', () => {
  it('asks for the first twenty cars once, says how many there are, and draws them', async () => {
    browseServer.answerTo = () => 124
    await openPageWithAds()
    await rest()
    expect(listQuestions()).toEqual([{ page: 1, limit: 20 }])
    expect(count()).toBe('124 سيارة')
    expect(listSpy.props.data).toHaveLength(20)
  })

  it('while the ads come, their places and the count’s place stand on the page', async () => {
    browseServer.answerTo = () => new Promise(() => {})
    await openPage()
    expect(screen.getByTestId('browse-skeleton')).toBeTruthy()
    expect(screen.getByTestId('browse-count-loading')).toBeTruthy()
    expect(screen.getByTestId('browse-circles')).toBeTruthy()
  })

  it('a link with a brand opens on it, with the brand’s tile lit and its chip in Arabic', async () => {
    mockLink.params = { make: 'Toyota', brandId: 'brand-toyota' }
    await openPageWithAds()
    expect(listQuestions()).toHaveLength(1)
    expect(lastAsked()).toEqual({ make: 'Toyota' })
    expect(isOn('browse-tile-Toyota')).toBe(true)
    expect(within(screen.getByTestId('browse-chip-brand')).getByText('تويوتا')).toBeTruthy()
  })

  it('a second link asks anew, and coming back with no link changes nothing', async () => {
    mockLink.params = { make: 'Toyota' }
    await openPageWithAds()
    mockLink.params = { make: 'Kia' }
    await drawAgain()
    await waitForQuestion({ make: 'Kia' })
    mockLink.params = {}
    await drawAgain()
    expect(isOn('browse-tile-Kia')).toBe(true)
    expect(listQuestions()).toHaveLength(2)
  })

  it('the first brands of the drawing stand first, and the rest wait in the list', async () => {
    await openPageWithAds()
    const tiles = screen.getAllByTestId(/^browse-tile-(?!glow)/).map(({ props }) => props.accessibilityLabel)
    expect(tiles).toEqual(['تويوتا', 'كيا', 'نيسان', 'أودي'])
  })

  it('an ad opens its own page', async () => {
    await openPageWithAds()
    await fireEvent.press(screen.getByLabelText(/سيارة 2/))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cars/[id]', params: { id: 'car-2' } })
  })
})

describe('choosing on the page itself', () => {
  beforeEach(() => openPageWithAds())

  it('a circle asks for its kind of ad and lights up; tapped again, all the ads are back', async () => {
    expect(isOn('browse-circle-all')).toBe(true)
    await tap('browse-circle-RENTAL')
    await waitForQuestion({ dealType: 'RENTAL' })
    expect([isOn('browse-circle-RENTAL'), isOn('browse-circle-all')]).toEqual([true, false])
    expect(screen.queryByTestId('browse-chip-deal')).toBeNull()

    await tap('browse-circle-RENTAL')
    expect(isOn('browse-circle-all')).toBe(true)
    // The first answer is still at hand: nobody waits for it twice.
    expect(screen.queryByTestId('browse-skeleton')).toBeNull()
  })

  it('a body on the second row, with its chip; the chip takes it off', async () => {
    await tap('browse-tab-bodyType')
    await tap('browse-tile-SUV')
    await waitForQuestion({ bodyType: 'SUV' })
    await tap('browse-chip-bodyType')
    expect(screen.queryByTestId('browse-chip-bodyType')).toBeNull()
    expect(isOn('browse-tile-SUV')).toBe(false)
  })

  it('«مسح الكل» asks first, and then takes every filter off', async () => {
    await tap('browse-circle-SALE')
    await tap('browse-tile-Kia')
    await tap('browse-clear-all')
    await tap('browse-reset-cancel')
    expect(isOn('browse-tile-Kia')).toBe(true)
    await tap('browse-clear-all')
    await tap('browse-reset')
    expect([isOn('browse-circle-all'), isOn('browse-tile-Kia')]).toEqual([true, false])
  })

  it('the order of the ads, from the count’s row', async () => {
    await tap('browse-sort')
    await tap('browse-option-priceLow')
    await waitForQuestion({ sortBy: 'price', sortOrder: 'asc' })
    expect(within(screen.getByTestId('browse-sort')).getByText('السعر: الأقل')).toBeTruthy()
  })
})

describe('the quick bar', () => {
  beforeEach(async () => {
    await openPageWithAds()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await scrollTo(300)
  })

  it('takes no touch until the page scrolls', async () => {
    await scrollTo(0)
    await tap('browse-pill-year')
    expect(screen.queryByTestId('browse-picker-sheet')).toBeNull()
  })

  it.each(['browse-pinned-back', 'browse-pinned-filters', 'browse-pinned-search', 'browse-pill-brand'])(
    '«%s» is small to the eye, and as large as a finger to the touch',
    (testID) => {
      const touched = screen.getByTestId(testID, { includeHiddenElements: true })
      const { hitSlop } = touched.props
      const { top, bottom } = typeof hitSlop === 'number' ? { top: hitSlop, bottom: hitSlop } : hitSlop
      expect(top + heightOf(touched) + bottom).toBeGreaterThanOrEqual(LEAST_TOUCH)
    },
  )

  it('scrolls in a strip that lets a finger’s whole height through', () => {
    expect(heightOf(screen.getByTestId('browse-quick-strip'))).toBeGreaterThanOrEqual(LEAST_TOUCH)
  })

  it.each(['browse-pinned-header', 'browse-quick-filters'])('stands on the light turquoise with the pinned header (%s)', (testID) => {
    expect(groundOf(testID)).toBe(Colors.cardMintSurface)
  })

  it.each(['browse-pinned-back', 'browse-pinned-filters', 'browse-pinned-search'])('«%s» is white on it', (testID) => {
    expect(groundOf(testID)).toBe(Colors.white)
  })

  it('a price range, said on its pill, and taken off by the pill’s own cross', async () => {
    await tap('browse-pill-price')
    await fireEvent.press(screen.getByText('1,000 إلى 3,000 ر.ع'))
    await waitForQuestion({ priceMin: 1000, priceMax: 3000 })
    expect(within(screen.getByTestId('browse-pill-price')).getByText('1,000 إلى 3,000 ر.ع')).toBeTruthy()
    await tap('browse-pill-price-clear')
    expect(within(screen.getByTestId('browse-pill-price')).getByText('السعر')).toBeTruthy()
  })

  it('a rental offers a day’s prices, and forgets a sale’s', async () => {
    await tap('browse-pill-price')
    await fireEvent.press(screen.getByText('1,000 إلى 3,000 ر.ع'))
    await tap('browse-circle-RENTAL')
    await waitForQuestion({ dealType: 'RENTAL' })
    await tap('browse-pill-price')
    await fireEvent.press(screen.getByText('أقل من 15 ر.ع'))
    await waitForQuestion({ dealType: 'RENTAL', priceMax: 14.999 })
  })

  it('a wanted ad has no condition to choose by', async () => {
    expect(screen.getByTestId('browse-pill-condition')).toBeTruthy()
    await tap('browse-circle-WANTED')
    expect(screen.queryByTestId('browse-pill-condition')).toBeNull()
    expect(within(screen.getByTestId('browse-pill-price')).getByText('الميزانية')).toBeTruthy()
  })

  it('the place: a governorate and then its wilaya, asked for together', async () => {
    await tap('browse-pill-governorate')
    await tapWhenThere('browse-option-2')
    await tapWhenThere('browse-option-20')
    await waitForQuestion({ governorateId: 2, wilayaId: 20 })
    expect(listQuestions()).toHaveLength(2)
    expect(within(screen.getByTestId('browse-pill-governorate')).getByText('صلالة')).toBeTruthy()
  })
})

describe('the search', () => {
  beforeEach(() => openPageWithAds())
  const type = (text: string) => fireEvent.changeText(screen.getByTestId('browse-search'), text)

  it('asks once, when the typing rests, and both fields hold the words', async () => {
    for (const text of ['ك', 'كا', 'كام', 'كامر', 'كامري ']) {
      await type(text)
      await pass(A_MOMENT)
    }
    expect(screen.getByTestId('browse-pinned-search', { includeHiddenElements: true }).props.value).toBe('كامري ')
    await rest()
    expect(listQuestions().map(asked)).toEqual([{}, { search: 'كامري' }])
  })

  it('an emptied field shows all the ads at once', async () => {
    await type('كامري')
    await waitForQuestion({ search: 'كامري' })
    browseServer.answerTo = () => 3
    await tap('browse-search-clear')
    expect(count()).toBe('3 سيارات')
  })
})

describe('the filters’ sheet', () => {
  const openFilters = () => tap('browse-filters')
  const button = () => within(screen.getByTestId('browse-show'))

  it('the page takes nothing until «عرض», which says how many ads it will show', async () => {
    browseServer.answerTo = ({ make }) => (make ? 11 : 124)
    await openPageWithAds()
    await openFilters()
    await button().findByText('عرض 124 سيارة')
    await tap('browse-pick-brand')
    await tap('browse-option-Toyota')
    await button().findByText('عرض 11 سيارة')
    expect(listQuestions()).toHaveLength(1)

    await tap('browse-show')
    await waitForQuestion({ make: 'Toyota' })
    await waitFor(() => expect(count()).toBe('11 سيارة'))
  })

  it('five quick changes ask for the count once', async () => {
    await openPageWithAds()
    await openFilters()
    await waitFor(() => expect(countQuestions()).toHaveLength(1))
    await tap('browse-more-filters')
    for (const choice of ['SALE', 'NEW', 'SEDAN', 'AUTOMATIC', 'PETROL']) {
      await tap(`browse-choice-${choice}`)
      await pass(A_MOMENT)
    }
    await rest()
    expect(countQuestions()).toHaveLength(2)
    expect(asked(countQuestions()[1])).toEqual({
      dealType: 'SALE',
      condition: 'NEW',
      bodyType: 'SEDAN',
      transmission: 'AUTOMATIC',
      fuelType: 'PETROL',
    })
  })

  it('a model waits for its brand, and a trim for its model', async () => {
    await openPageWithAds()
    await openFilters()
    expect(within(screen.getByTestId('browse-pick-model')).getByText('اختار الماركة أول')).toBeTruthy()
    expect(screen.getByTestId('browse-pick-model').props.accessibilityState.disabled).toBe(true)
    await tap('browse-pick-brand')
    await tap('browse-option-Toyota')
    await waitFor(() => expect(browseServer.asked.map(({ path }) => path)).toContain('/cars/brands/brand-toyota/models'))
    await tap('browse-pick-model')
    await tapWhenThere('browse-option-Camry')
    await tap('browse-pick-trim')
    await tapWhenThere('browse-option-GLX')
    await tap('browse-show')
    await waitForQuestion({ make: 'Toyota', model: 'Camry', trim: 'GLX' })
  })

  it('closed without «عرض», it forgets what was chosen in it', async () => {
    await openPageWithAds()
    await openFilters()
    await tap('browse-choice-RENTAL')
    await tap('browse-picker-close')
    expect(isOn('browse-circle-all')).toBe(true)
    await openFilters()
    expect(isOn('browse-choice-RENTAL')).toBe(false)
  })

  it('«امسح» takes everything off in the sheet, and the page follows with «عرض»', async () => {
    mockLink.params = { make: 'Kia', dealType: 'SALE' }
    await openPageWithAds()
    await openFilters()
    await tap('browse-wipe')
    expect(isOn('browse-tile-Kia')).toBe(true)
    await tap('browse-show')
    expect(isOn('browse-tile-Kia')).toBe(false)
  })

  it('a slider asks for the price it was left at, and for none at its own end', async () => {
    await openPageWithAds()
    await openFilters()
    const slider = within(screen.getByTestId('browse-slider-price'))
    const lowerTheTop = () =>
      fireEvent(slider.getByLabelText('السعر إلى'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    expect(screen.getByTestId('browse-slider-price-words').props.children).toBe('الكل')
    await lowerTheTop()
    await lowerTheTop()
    expect(screen.getByTestId('browse-slider-price-words').props.children).toBe('حتى 29,000 ر.ع')
    await tap('browse-show')
    await waitForQuestion({ priceMax: 29_000 })
  })

  it('a list that did not come says so, and comes when asked again', async () => {
    browseServer.brandsFail = true
    await openPageWithAds()
    await openFilters()
    await tap('browse-pick-brand')
    browseServer.brandsFail = false
    await tapWhenThere('browse-options-retry')
    expect(await screen.findByTestId('browse-option-Toyota')).toBeTruthy()
  })
})

describe('to the end of the list', () => {
  it('more ads come as the reader nears the end, and the last page ends on the section’s banner', async () => {
    browseServer.answerTo = () => 25
    await openPageWithAds()
    expect(screen.getByTestId('browse-loading-more')).toBeTruthy()
    await reachEnd()
    await waitFor(() => expect(listSpy.props.data).toHaveLength(25))
    expect(listQuestions().map(({ page }) => page)).toEqual([1, 2])
    expect(screen.getByTestId('browse-end')).toBeTruthy()
    expect(screen.getByTestId('browse-banner')).toBeTruthy()

    await reachEnd()
    expect(listQuestions()).toHaveLength(2)
  })

  it('a page that fails keeps the ads, waits for a tap, and then goes on', async () => {
    browseServer.answerTo = ({ page }) => (page === 2 ? failures.server() : 25)
    await openPageWithAds()
    await reachEnd()
    await screen.findByTestId('browse-more-error')
    await reachEnd()
    expect(listQuestions()).toHaveLength(2)
    expect(listSpy.props.data).toHaveLength(20)

    browseServer.answerTo = () => 25
    await tap('browse-more-error-retry')
    await waitFor(() => expect(listSpy.props.data).toHaveLength(25))
  })

  it('a list of one page has no «وصلت آخر النتائج»', async () => {
    await openPageWithAds()
    expect(screen.queryByTestId('browse-end')).toBeNull()
    expect(screen.getByTestId('browse-banner')).toBeTruthy()
  })
})

describe('when there is nothing to show', () => {
  it.each(['offline', 'timeout', 'busy', 'server'] as const)('%s: says why, and the retry brings the ads', async (kind) => {
    browseServer.answerTo = () => failures[kind]()
    await openPage()
    await screen.findByTestId(`browse-error-${kind}`)
    expect(screen.queryByTestId('browse-circles')).toBeNull()
    expect(screen.getByTestId('browse-pinned-back')).toBeTruthy()

    browseServer.answerTo = () => 3
    await tap('browse-retry')
    expect(await firstAd()).toBeTruthy()
  })

  it('a section with no ads offers to add one, and hides what there is nothing to choose with', async () => {
    browseServer.answerTo = () => 0
    await openPage()
    await screen.findByTestId('browse-empty')
    expect(screen.getByTestId('browse-circles')).toBeTruthy()
    expect(screen.queryByTestId('browse-visual')).toBeNull()
  })

  it('filters that find nothing: the page offers to take them off', async () => {
    browseServer.answerTo = ({ make }) => (make ? 0 : 3)
    mockLink.params = { make: 'Kia' }
    await openPage()
    await screen.findByTestId('browse-no-matches')
    expect(count()).toBe('ما شي نتائج')
    await tap('browse-clear-filters')
    expect(await firstAd()).toBeTruthy()
  })

  it('words that find nothing are said back, and can be taken away', async () => {
    browseServer.answerTo = ({ search }) => (search ? 0 : 3)
    mockLink.params = { search: 'زحل' }
    await openPage()
    expect(await screen.findByText('ما حصّلنا شي لـ «زحل»')).toBeTruthy()
    expect(screen.queryByTestId('browse-clear-filters')).toBeNull()
    await tap('browse-clear-text')
    expect(await firstAd()).toBeTruthy()
  })
})

describe('the ads read again', () => {
  it('pulled down: the first page alone is asked for, and the reader is told', async () => {
    browseServer.answerTo = () => 25
    await openPageWithAds()
    await reachEnd()
    await waitFor(() => expect(listSpy.props.data).toHaveLength(25))
    await pullToRefresh()
    expect(listQuestions().map(({ page }) => page)).toEqual([1, 2, 1])
    expect(toasts).toHaveBeenLastCalledWith({ kind: 'success', title: 'حدّثنا الإعلانات' })
  })

  it('a refresh that fails keeps the ads and says they are old; the bar’s own retry clears it', async () => {
    await openPageWithAds()
    browseServer.answerTo = () => failures.server()
    await pullToRefresh()
    expect(toasts).toHaveBeenLastCalledWith({ kind: 'error', title: 'ما قدرنا نحدّث الإعلانات' })
    expect(listSpy.props.data).toHaveLength(3)

    browseServer.answerTo = () => 3
    await tap('browse-stale-retry')
    await waitFor(() => expect(screen.queryByTestId('browse-stale')).toBeNull())
  })

  it('without a connection a pull asks for nothing, and the page says the ads are the last ones', async () => {
    await openPageWithAds()
    await act(async () => onlineManager.setOnline(false))
    expect(screen.getByTestId('browse-offline')).toBeTruthy()
    await pullToRefresh()
    expect(listQuestions()).toHaveLength(1)
    expect(toasts).toHaveBeenLastCalledWith({ kind: 'error', title: 'ما شي نت' })
  })

  it('a page that failed without a connection asks by itself once it is back', async () => {
    browseServer.answerTo = () => failures.offline()
    onlineManager.setOnline(false)
    await openPage()
    await screen.findByTestId('browse-error-offline')
    browseServer.answerTo = () => 3
    await act(async () => onlineManager.setOnline(true))
    expect(await firstAd()).toBeTruthy()
  })
})

describe('the scroll', () => {
  it('brings in a header with the search and the way back, which cannot be reached before', async () => {
    await openPageWithAds()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    expect(screen.queryByTestId('browse-pinned-back')).toBeNull()
    await scrollTo(400)
    await drawAgain()
    await tap('browse-pinned-back')
    expect(router.back).toHaveBeenCalledTimes(1)
  })

  it('draws nothing again', async () => {
    await openPageWithAds()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    onDraw.mockClear()
    for (const y of [10, 60, 140, 900, 2400]) await scrollTo(y)
    expect(onDraw).not.toHaveBeenCalled()
  })

  it('new results start under the header when the reader was far down in the old ones', async () => {
    await openPageWithAds()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await scrollTo(2400)
    await tap('browse-tile-Kia')
    await waitFor(() => expect(listSpy.scrollToOffset).toHaveBeenCalledTimes(1))
    const [{ offset, animated }] = listSpy.scrollToOffset.mock.calls[0]
    expect(offset).toBeGreaterThan(400)
    expect(offset).toBeLessThan(600)
    expect(animated).toBe(false)
  })

  it('at the top, a filter does not move the page', async () => {
    await openPageWithAds()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await tap('browse-tile-Kia')
    await rest()
    expect(listSpy.scrollToOffset).not.toHaveBeenCalled()
  })

  it('one that stops between the page’s two looks goes on to the nearer; a finger that comes back stops it', async () => {
    await openPageWithAds()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await scrollTo(20)
    await scrollTo(20, 'endDrag')
    await scrollTo(20, 'beginDrag')
    await rest()
    expect(listSpy.scrollToOffset).not.toHaveBeenCalled()
    await scrollTo(20, 'endDrag')
    await rest()
    expect(listSpy.scrollToOffset).toHaveBeenCalledWith({ offset: 0, animated: false })
  })
})
