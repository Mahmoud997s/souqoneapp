import { useReducedMotion } from 'react-native-reanimated'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { BROWSE } from '../browseTokens'
import { listSpy, measureList, scrollTo } from './browseList'
import { browseServer, resetServer } from './browseServer'
import { closeClient, drawAgain, openPage, openPageWithAds } from './openPage'

jest.mock('../../../api/client', () => ({
  TIMEOUT_LIST_SEARCH_MS: 15_000,
  apiClient: { get: (...ask: [string]) => jest.requireActual('./browseServer').answerGet(...ask) },
}))
jest.mock('@shopify/flash-list', () => jest.requireActual('./browseList').flashListOfViews())
// The library itself, so the page and the arrow really move with the test's clock.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => false),
}))
let mockIsInFront = true
jest.mock('expo-router', () => ({
  ...jest.requireActual('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock(),
  useLocalSearchParams: () => ({}),
  useIsFocused: () => mockIsInFront,
}))

const { afterMs, riseMs, fallMs, rise, stayMs, fadeMs, step, stepMs } = BROWSE.hint
const LONG = { room: 700, content: 9000 }
const A_FRAME = 17

const pass = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms))
/** What the library last drew, which the test's own tree is not told. */
const drawn = (testID: string) => screen.getByTestId(testID, { includeHiddenElements: true }).props.jestAnimatedStyle.value
const pageMovedBy = () => drawn('browse-body').transform[0].translateY
const arrowMovedBy = () => drawn('browse-scroll-arrow').transform[0].translateY
const hintOpacity = () => drawn('browse-scroll-hint').opacity
const touch = () => fireEvent(screen.getByTestId('browse-cars'), 'touchStart')

/** The page has risen as far as it goes. */
const UP = afterMs + riseMs
/** It is back in its place, and the arrow stands in full. */
const ARROW = fallMs + fadeMs + 3 * A_FRAME
const WHOLE = UP + ARROW + stayMs

async function openMeasured(size = LONG) {
  await openPageWithAds()
  await measureList(size)
}

/** Another page comes over this one, or goes from over it. */
async function setInFront(isInFront: boolean) {
  mockIsInFront = isInFront
  await drawAgain()
}

/** Nothing moves and nothing shows, for as long as the whole of it would take. */
async function expectNothing() {
  for (let left = WHOLE; left > 0; left -= riseMs) {
    await pass(riseMs)
    expect([pageMovedBy(), hintOpacity()]).toEqual([0, 0])
  }
}

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  resetServer()
  mockIsInFront = true
})
afterEach(() => {
  closeClient()
  jest.mocked(useReducedMotion).mockReturnValue(false)
  jest.useRealTimers()
})

describe('a reader who stays at the top', () => {
  it('sees the page rise a little and come back, then the arrow for a while, and all of it once', async () => {
    await openMeasured()
    await pass(UP)
    expect(pageMovedBy()).toBeCloseTo(-rise, 0)
    expect(hintOpacity()).toBe(0)
    await pass(ARROW)
    expect([pageMovedBy(), hintOpacity()]).toEqual([0, 1])
    await pass(stayMs)
    expect(hintOpacity()).toBe(0)
    await expectNothing()
  })

  it('sees the arrow go down and up, over what to do', async () => {
    await openMeasured()
    await pass(UP + fallMs)
    const places: number[] = []
    for (let i = 0; i < 4; i++) {
      await pass(stepMs)
      places.push(Math.round(arrowMovedBy() / step))
    }
    expect(places).toEqual([1, 0, 1, 0])
    expect(screen.getByText('اسحب لتشوف أكتر', { includeHiddenElements: true })).toBeTruthy()
  })

  it('has no part of the list drawn again for it', async () => {
    await openMeasured()
    const given = listSpy.props
    await pass(WHOLE)
    expect(listSpy.props).toBe(given)
  })
})

describe('it ends at once', () => {
  it('for a touch before it began', async () => {
    await openMeasured()
    await touch()
    await expectNothing()
  })

  it('for a touch while the page is up: the page comes back, and no arrow follows', async () => {
    await openMeasured()
    await pass(UP)
    await touch()
    await pass(fallMs + A_FRAME)
    await expectNothing()
  })

  it.each([
    ['a touch', touch],
    ['a scroll with no finger, as a screen reader makes', () => scrollTo(40)],
  ])('for %s while the arrow shows', async (_what, act) => {
    await openMeasured()
    await pass(UP + ARROW)
    await act()
    await pass(fadeMs + 2 * A_FRAME)
    expect(hintOpacity()).toBe(0)
  })

  it('for another page over this one, and does not start over when that page goes', async () => {
    await openMeasured()
    await pass(UP)
    await setInFront(false)
    await pass(fallMs + A_FRAME)
    await expectNothing()
    await setInFront(true)
    await expectNothing()
  })
})

describe('it is left out', () => {
  it('while another page is in front', async () => {
    mockIsInFront = false
    await openMeasured()
    await expectNothing()
  })

  it('of a page with nearly all of its ads on the screen', async () => {
    await openMeasured({ room: 700, content: 800 })
    await expectNothing()
  })

  it('of a page that shows no ads', async () => {
    browseServer.answerTo = () => 0
    await openPage()
    await screen.findByTestId('browse-empty')
    await measureList(LONG)
    await expectNothing()
  })
})

it('with reduced motion the page and the arrow stand still, and the words still show', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(true)
  await openMeasured()
  await pass(afterMs + fadeMs + 3 * A_FRAME)
  expect(hintOpacity()).toBe(1)
  await pass(stepMs)
  expect([pageMovedBy(), arrowMovedBy()]).toEqual([0, 0])
})
