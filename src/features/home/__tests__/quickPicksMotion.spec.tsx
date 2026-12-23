import React from 'react'
import { StyleSheet } from 'react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { makeMutable, useReducedMotion, type SharedValue } from 'react-native-reanimated'
import { favoritesApi } from '../../../api/favorites'
import { FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT } from '../../../components/cards/featuredCardLayout'
import { ListingCard } from '../../../components/cards/ListingCard'
import { getCardModel } from '../../../components/cards/model/cardModel'
import { mapListingToCard } from '../../../utils/mappers'
import { QuickPicksMotion } from '../components/blocks/QuickPicksMotion'
import { HOME } from '../homeTokens'

// The library itself, so the picks really move with the test's clock.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => false),
}))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn() } }))
// The real rules, counted: the card asks for its model once each time it is drawn.
jest.mock('../../../components/cards/model/cardModel', () => {
  const actual = jest.requireActual('../../../components/cards/model/cardModel')
  return { ...actual, getCardModel: jest.fn(actual.getCardModel) }
})

const HIDDEN = { includeHiddenElements: true }
const car = mapListingToCard({ id: 'car-1', title: 'كامري', dealType: 'SALE', price: 8500, images: [{ url: 'https://img.example.com/1.jpg' }] })
const open = jest.fn()

interface PickProps {
  shown: SharedValue<boolean>
  isPageOpen?: boolean
  isQuickPick?: boolean
}

let client: QueryClient

/** A card of the home's rows, as the page draws it. */
function Pick({ shown, isPageOpen = true, isQuickPick = true }: PickProps) {
  return (
    <QueryClientProvider client={client}>
      <QuickPicksMotion areShown={shown} isPageOpen={isPageOpen}>
        <ListingCard item={car} onPress={open} size="featured" isQuickPick={isQuickPick} />
      </QuickPicksMotion>
    </QueryClientProvider>
  )
}

const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms))
/** What the library last drew, which the test's own tree is not told. */
const movedBy = (testID: string) => screen.getByTestId(testID, HIDDEN).props.jestAnimatedStyle.value.transform[0]
const degrees = () => Number.parseFloat(movedBy('card-featured-edge-light').rotate)
/** Where the light over the photo is: a card's width to the left before it comes in, and to the right once it has left. */
const glowAt = () => movedBy('card-featured-glow').translateX
const degreesIn = async (ms: number) => {
  const before = degrees()
  await pass(ms)
  return degrees() - before
}
const timesDrawn = () => jest.mocked(getCardModel).mock.calls.length

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  jest.mocked(useReducedMotion).mockReturnValue(false)
  jest.mocked(favoritesApi.ids).mockReturnValue(new Promise(() => undefined))
  client = new QueryClient()
})
afterEach(() => {
  client.clear()
  jest.useRealTimers()
})

describe("the light on a quick pick's edge", () => {
  /** The hand hangs down, so an eighth of a turn puts it at the lower left. */
  const CORNER = 45

  it('goes round and round while the card shows, and never draws the card again', async () => {
    await render(<Pick shown={makeMutable(true)} />)
    await pass(100)
    const drawn = timesDrawn()
    expect(await degreesIn(900)).toBeGreaterThan(60)
    await pass(10_000)
    expect(await degreesIn(200)).not.toBe(0)
    expect(timesDrawn()).toBe(drawn)
  })

  it('stops where it is when the card leaves the screen, and goes on from there', async () => {
    const shown = makeMutable(true)
    await render(<Pick shown={shown} />)
    await pass(1000)
    await act(async () => {
      shown.value = false
    })
    await pass(50)
    const stopped = degrees()
    expect(stopped).toBeGreaterThan(CORNER)
    expect(await degreesIn(2000)).toBe(0)

    await act(async () => {
      shown.value = true
    })
    await pass(100)
    expect(degrees()).toBeGreaterThan(stopped)
    expect(degrees()).toBeLessThan(stopped + 45)
    // As fast as before.
    const half = await degreesIn(HOME.quickPicksMotion.turnMs / 2)
    expect(half).toBeGreaterThan(170)
    expect(half).toBeLessThan(190)
  })

  it('stands still while another page is open', async () => {
    const shown = makeMutable(true)
    const view = await render(<Pick shown={shown} />)
    await pass(500)
    await view.rerender(<Pick shown={shown} isPageOpen={false} />)
    await pass(50)
    expect(await degreesIn(2000)).toBe(0)
  })

  it("stands at the card's lower left corner with reduced motion", async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true)
    await render(<Pick shown={makeMutable(true)} />)
    await pass(2000)
    expect(degrees()).toBe(CORNER)
  })
})

describe("the light over a quick pick's photo", () => {
  const { glowMs, glowRestMs } = HOME.quickPicksMotion

  it('passes from the left of the screen to the right, rests out of the photo, and passes again', async () => {
    await render(<Pick shown={makeMutable(true)} />)
    await pass(glowRestMs - 100)
    expect(glowAt()).toBe(-FEATURED_CARD_WIDTH)

    await pass(100 + glowMs / 2)
    const middle = glowAt()
    expect(Math.abs(middle)).toBeLessThan(FEATURED_CARD_WIDTH / 4)
    await pass(glowMs / 4)
    expect(glowAt()).toBeGreaterThan(middle)

    await pass(glowMs / 4 + glowRestMs / 2)
    expect(Math.abs(glowAt())).toBeCloseTo(FEATURED_CARD_WIDTH)
    await pass(glowRestMs / 2 + glowMs / 2)
    expect(Math.abs(glowAt())).toBeLessThan(FEATURED_CARD_WIDTH / 4)
  })

  it('starts out of the photo again on a card that comes back to the screen', async () => {
    const shown = makeMutable(true)
    await render(<Pick shown={shown} />)
    await pass(glowRestMs + glowMs / 2)
    await act(async () => {
      shown.value = false
    })
    await pass(5000)
    await act(async () => {
      shown.value = true
    })
    await pass(100)
    expect(glowAt()).toBe(-FEATURED_CARD_WIDTH)
  })

  it('never comes with reduced motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true)
    await render(<Pick shown={makeMutable(true)} />)
    await pass(glowRestMs + glowMs / 2)
    expect(glowAt()).toBe(-FEATURED_CARD_WIDTH)
  })

  it('lies on the photo, and lets a finger through to the card', async () => {
    await render(<Pick shown={makeMutable(true)} />)
    const glow = screen.getByTestId('card-featured-glow', HIDDEN)
    expect(glow.props.pointerEvents).toBe('none')
    expect(StyleSheet.flatten(glow.parent?.props.style).height).toBe(FEATURED_PHOTO_HEIGHT)

    await fireEvent.press(screen.getByTestId('listing-card-open'))
    expect(open).toHaveBeenCalledTimes(1)
  })
})

it('gives a card of the same size that is no quick pick its edge alone: no light, and no glow round it', async () => {
  const glow = () => StyleSheet.flatten(screen.getByTestId('listing-card').props.style).boxShadow
  const pick = await render(<Pick shown={makeMutable(true)} />)
  expect(glow()).toHaveLength(1)
  await pick.unmount()

  await render(<Pick shown={makeMutable(true)} isQuickPick={false} />)
  expect(glow()).toBeUndefined()
  expect(screen.getByTestId('card-featured-edge')).toBeTruthy()
  expect(screen.queryByTestId('card-featured-edge-light')).toBeNull()
  expect(screen.queryByTestId('card-featured-glow', HIDDEN)).toBeNull()
})
