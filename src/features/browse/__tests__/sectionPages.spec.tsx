import { router } from 'expo-router'
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { BUSES } from '../sections/buses/busesSection'
import { EQUIPMENT } from '../sections/equipment/equipmentSection'
import { PARTS } from '../sections/parts/partsSection'
import { browseServer, listQuestions, resetServer } from './browseServer'
import { measureTop, scrollTo } from './browseList'
import { closeClient, openPage } from './openPage'

const mockLink: { params: Record<string, string> } = { params: {} }

jest.mock('../../../api/client', () => ({
  TIMEOUT_LIST_SEARCH_MS: 15_000,
  apiClient: { get: (...ask: [string]) => jest.requireActual('./browseServer').answerGet(...ask) },
}))
jest.mock('@shopify/flash-list', () => jest.requireActual('./browseList').flashListOfViews())
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('../../../__tests__/helpers/reanimatedOnTestEvents').reanimatedOnTestEvents(),
  useReducedMotion: () => true,
}))
jest.mock('expo-router', () => ({
  ...jest.requireActual('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock(),
  useLocalSearchParams: () => mockLink.params,
}))

const tap = (testID: string) => fireEvent.press(screen.getByTestId(testID))
const ad = (title: string) => screen.findByLabelText(new RegExp(title))
const tiles = () => screen.getAllByTestId(/^browse-tile-(?!glow)/).map(({ props }) => props.accessibilityLabel)
const waitForQuestion = (query: object) =>
  waitFor(() => {
    const { page: _page, limit: _limit, ...last } = listQuestions().at(-1) ?? {}
    expect(JSON.parse(JSON.stringify(last))).toEqual(query)
  })
const listsAsked = () => browseServer.asked.map(({ path }) => path).filter((path) => ['/listings', '/buses', '/equipment', '/parts'].includes(path))

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  resetServer()
  mockLink.params = {}
})
afterEach(() => {
  closeClient()
  jest.useRealTimers()
})

describe('the buses page', () => {
  it('draws the buses of its own list, and each opens its page', async () => {
    browseServer.answerTo = () => 2
    await openPage(BUSES)
    await fireEvent.press(await ad('باص 1'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/buses/[id]', params: { id: 'bus-1' } })
    expect(listsAsked()).toEqual(['/buses'])
    expect(screen.getByTestId('browse-count').props.children).toBe('باصين')
  })

  it('the makers people look for stand first in Arabic, and «أخرى» ends the row and finds what is in no list', async () => {
    await openPage(BUSES)
    await ad('باص 1')
    await waitFor(() => expect(tiles()).toHaveLength(11))
    expect(tiles().slice(0, 3)).toEqual(['تويوتا', 'نيسان', 'هيونداي'])
    expect(tiles().at(-1)).toBe('أخرى')
    expect(tiles()).not.toContain('أنكاي')
    await tap('browse-tile-Other')
    await waitForQuestion({ make: 'Other' })
  })

  it('a sale with a contract has a circle of its own', async () => {
    await openPage(BUSES)
    await ad('باص 1')
    await tap('browse-circle-SALE_WITH_CONTRACT')
    await waitForQuestion({ dealType: 'SALE', hasContract: true })
  })

  it('opened on the premium buses, the page says so, and its chip shows them all', async () => {
    mockLink.params = { isPremium: 'true' }
    await openPage(BUSES)
    await ad('باص 1')
    await waitForQuestion({ isPremium: true })
    expect(within(screen.getByTestId('browse-chip-premium')).getByText('مميز')).toBeTruthy()
    await tap('browse-chip-premium')
    await waitForQuestion({})
  })

  it('a rental has the prices of a day', async () => {
    await openPage(BUSES)
    await ad('باص 1')
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await scrollTo(300)
    await tap('browse-circle-RENTAL')
    await tap('browse-pill-price')
    await fireEvent.press(screen.getByText('50 إلى 100 ر.ع'))
    await waitForQuestion({ dealType: 'RENTAL', minPrice: 50, maxPrice: 100 })
  })
})

describe('the equipment page', () => {
  it('draws the machines of its own list, and each opens its page', async () => {
    await openPage(EQUIPMENT)
    await fireEvent.press(await ad('معدة 3'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/[id]', params: { id: 'machine-3' } })
    expect(listsAsked()).toEqual(['/equipment'])
  })

  it('the operators’ circle is a link: it opens their page, and filters nothing here', async () => {
    await openPage(EQUIPMENT)
    await ad('معدة 1')
    await fireEvent.press(screen.getByRole('link', { name: 'المشغلين' }))
    expect(router.push).toHaveBeenCalledWith('/equipment/operators/browse')
    expect(screen.getByTestId('browse-circle-all').props.accessibilityState.selected).toBe(true)
    expect(listQuestions()).toHaveLength(1)
  })

  it('a kind of machine, from the first row', async () => {
    await openPage(EQUIPMENT)
    await ad('معدة 1')
    expect(tiles().slice(0, 2)).toEqual(['حفار', 'لودر / شيول'])
    await tap('browse-tile-FORKLIFT')
    await waitForQuestion({ equipmentType: 'FORKLIFT' })
  })
})

describe('the parts page', () => {
  const chips = () => screen.queryAllByTestId(/^browse-chip-/).map(({ props }) => props.testID)
  const isLit = (circle: string) => screen.getByTestId(`browse-circle-${circle}`).props.accessibilityState.selected

  it('draws the parts of its own list, and each opens its page', async () => {
    await openPage(PARTS)
    await fireEvent.press(await ad('قطعة 2'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/parts/[id]', params: { id: 'part-2' } })
    expect(listsAsked()).toEqual(['/parts'])
  })

  it('genuine and wanted are two questions: both are asked together, and «الكل» takes both off', async () => {
    await openPage(PARTS)
    await ad('قطعة 1')
    expect(isLit('all')).toBe(true)
    await tap('browse-circle-true')
    await tap('browse-circle-WANTED')
    await waitForQuestion({ isOriginal: true, dealType: 'WANTED' })
    expect([isLit('all'), isLit('true'), isLit('false'), isLit('WANTED')]).toEqual([false, true, false, true])
    expect(chips()).toEqual(['browse-chip-original', 'browse-chip-deal'])
    await tap('browse-circle-all')
    await waitForQuestion({})
    expect(isLit('all')).toBe(true)
  })

  it('genuine or not is one question: the second takes the place of the first', async () => {
    await openPage(PARTS)
    await ad('قطعة 1')
    await tap('browse-circle-true')
    await tap('browse-circle-false')
    await waitForQuestion({ isOriginal: false })
  })

  it('the brands row ends with the parts that fit every brand', async () => {
    await openPage(PARTS)
    await ad('قطعة 1')
    await tap('browse-tab-brand')
    await waitFor(() => expect(tiles()).toEqual(['تويوتا', 'نيسان', 'كيا', 'أودي', 'تناسب كل الماركات']))
    await tap('browse-tile-all')
    await waitForQuestion({ make: 'all' })
  })

  it('a part’s own number is written in the filters, and asked for without the spaces round it', async () => {
    await openPage(PARTS)
    await ad('قطعة 1')
    await tap('browse-filters')
    await fireEvent.changeText(screen.getByTestId('browse-write-partNumber'), ' 04465-60340 ')
    await tap('browse-show')
    await waitForQuestion({ partNumber: '04465-60340' })
    expect(within(screen.getByTestId('browse-chip-partNumber')).getByText('رقم 04465-60340')).toBeTruthy()
  })

  it('a number of spaces alone is no filter', async () => {
    await openPage(PARTS)
    await ad('قطعة 1')
    await tap('browse-filters')
    await fireEvent.changeText(screen.getByTestId('browse-write-partNumber'), '   ')
    await tap('browse-show')
    expect(chips()).toEqual([])
    expect(listQuestions()).toHaveLength(1)
  })
})
