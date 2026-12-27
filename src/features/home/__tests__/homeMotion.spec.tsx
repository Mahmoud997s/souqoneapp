import React, { Profiler } from 'react'
import { Dimensions, processColor, StyleSheet } from 'react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { makeMutable, useReducedMotion, type SharedValue } from 'react-native-reanimated'
import { favoritesApi } from '../../../api/favorites'
import { FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT } from '../../../components/cards/featuredCardLayout'
import { Colors } from '../../../constants/colors'
import { PERSON_BANNER } from '../../../components/ui/personBannerLayout'
import { HOME_BANNERS } from '../../../constants/homeBanners'
import { ListingCard } from '../../../components/cards/ListingCard'
import { getCardModel } from '../../../components/cards/model/cardModel'
import { mapListingToCard } from '../../../utils/mappers'
import { BannerCarousel } from '../components/blocks/BannerCarousel'
import { CategoryGrid } from '../components/blocks/CategoryGrid'
import { HomeMotion } from '../components/blocks/HomeMotion'
import { HomeWordmark } from '../components/header/HomeWordmark'
import { GLOW } from '../../../components/ui/motion/usePhotosGlow'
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
const NEVER = makeMutable(false)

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
      <HomeMotion picksShown={shown} bannersShown={shown} tilesShown={NEVER} isPageOpen={isPageOpen}>
        <ListingCard item={car} onPress={open} size="featured" isQuickPick={isQuickPick} />
      </HomeMotion>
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
    const half = await degreesIn(HOME.motion.turnMs / 2)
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
  const { passMs, restMs } = GLOW

  it('passes from the left of the screen to the right, rests out of the photo, and passes again', async () => {
    await render(<Pick shown={makeMutable(true)} />)
    await pass(restMs - 100)
    expect(glowAt()).toBe(-FEATURED_CARD_WIDTH)

    await pass(100 + passMs / 2)
    const middle = glowAt()
    expect(Math.abs(middle)).toBeLessThan(FEATURED_CARD_WIDTH / 4)
    await pass(passMs / 4)
    expect(glowAt()).toBeGreaterThan(middle)

    await pass(passMs / 4 + restMs / 2)
    expect(Math.abs(glowAt())).toBeCloseTo(FEATURED_CARD_WIDTH)
    await pass(restMs / 2 + passMs / 2)
    expect(Math.abs(glowAt())).toBeLessThan(FEATURED_CARD_WIDTH / 4)
  })

  it('starts out of the photo again on a card that comes back to the screen', async () => {
    const shown = makeMutable(true)
    await render(<Pick shown={shown} />)
    await pass(restMs + passMs / 2)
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
    await pass(restMs + passMs / 2)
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

describe('the light over the banners', () => {
  const { passMs, restMs, sectionsEveryMs } = GLOW
  let rowsDrawn: number

  it("is the one of the sections' pictures: it passes over all of them together, and never draws them again", async () => {
    rowsDrawn = 0
    const shown = makeMutable(true)
    await render(
      <QueryClientProvider client={client}>
        <HomeMotion picksShown={shown} bannersShown={shown} tilesShown={shown} isPageOpen>
          <Profiler id="banners" onRender={() => (rowsDrawn += 1)}>
            <BannerCarousel onOpen={open} />
          </Profiler>
          <CategoryGrid onOpen={open} />
          <ListingCard item={car} onPress={open} size="featured" isQuickPick />
        </HomeMotion>
      </QueryClientProvider>,
    )
    const placesOf = (testID: string | RegExp): number[] =>
      screen.getAllByTestId(testID, HIDDEN).map(({ props }) => props.jestAnimatedStyle.value.transform[0].translateX)
    const width = StyleSheet.flatten(screen.getByTestId('home-banner-post').props.style).width as number
    const carsWidth = -placesOf('home-tile-glow')[0]
    /** How far each light has gone through its own box, from -1 to 1. */
    const banners = () => placesOf(/^home-banner-.*-glow$/).map((place) => place / width)

    expect(banners()).toEqual(HOME_BANNERS.map(() => -1))
    const drawn = rowsDrawn
    await pass(restMs + passMs / 2)
    const tile = placesOf('home-tile-glow')[0] / carsWidth
    for (const share of banners()) expect(share).toBeCloseTo(tile)
    expect(Math.abs(tile)).toBeLessThan(0.25)

    // The quick pick has its next light, and the banners wait for the next one of the pictures.
    await pass(restMs + passMs)
    expect(Math.abs(glowAt())).toBeLessThan(FEATURED_CARD_WIDTH / 4)
    for (const share of banners()) expect(Math.abs(share)).toBeCloseTo(1)
    await pass(sectionsEveryMs - restMs - passMs)
    for (const share of banners()) expect(Math.abs(share)).toBeLessThan(0.25)
    expect(rowsDrawn).toBe(drawn)
  })

  it('stays inside the card, under the head that rises over it, and lets a finger through', async () => {
    await render(
      <HomeMotion picksShown={NEVER} bannersShown={makeMutable(true)} tilesShown={NEVER} isPageOpen>
        <BannerCarousel onOpen={open} />
      </HomeMotion>,
    )
    const box = screen.getAllByTestId(/^home-banner-.*-glow$/, HIDDEN)[0].parent
    expect(box?.props.pointerEvents).toBe('none')
    expect(StyleSheet.flatten(box?.props.style)).toMatchObject({ top: 0, bottom: 0, borderRadius: 20, overflow: 'hidden' })
    expect(StyleSheet.flatten(box?.parent?.props.style).height).toBe(PERSON_BANNER.height)
  })
})

describe("the light over the sections' pictures", () => {
  const { passMs, restMs, sectionsEveryMs } = GLOW
  const SIX = 6
  /** The width of the cars' picture, the first one: three fifths of its row. */
  const { width: screenWidth } = Dimensions.get('window')
  const CARS_WIDTH = (screenWidth - 2 * HOME.side - HOME.grid.large.gap) * 0.6

  const glows = () => screen.getAllByTestId('home-tile-glow', HIDDEN)
  const placeOf = (glow: ReturnType<typeof glows>[number]) => glow.props.jestAnimatedStyle.value.transform[0].translateX
  /** The light is over the picture, and not past one of its sides. */
  const isPassing = () => Math.abs(placeOf(glows()[0])) < CARS_WIDTH * 0.9
  const middleOfPass = passMs / 2

  let gridsDrawn: number
  const Tiles = ({ shown, isPageOpen = true }: { shown: SharedValue<boolean>; isPageOpen?: boolean }) => (
    <HomeMotion picksShown={NEVER} bannersShown={NEVER} tilesShown={shown} isPageOpen={isPageOpen}>
      <Profiler id="grid" onRender={() => (gridsDrawn += 1)}>
        <CategoryGrid onOpen={open} />
      </Profiler>
    </HomeMotion>
  )
  const setShown = (shown: SharedValue<boolean>, value: boolean) =>
    act(async () => {
      shown.value = value
    })

  beforeEach(() => {
    gridsDrawn = 0
  })

  it('passes over all six together from left to right, then once every 30 seconds, and never draws them again', async () => {
    await render(<Tiles shown={makeMutable(true)} />)
    expect(sectionsEveryMs).toBe(30_000)
    const drawn = gridsDrawn
    await pass(restMs - 100)
    expect(isPassing()).toBe(false)
    await pass(100 + middleOfPass)
    expect(glows()).toHaveLength(SIX)
    for (const glow of glows()) expect(Math.abs(placeOf(glow))).toBeLessThan(CARS_WIDTH / 4)
    const middle = placeOf(glows()[0])
    await pass(passMs / 4)
    expect(placeOf(glows()[0])).toBeGreaterThan(middle)

    const seen: boolean[] = []
    for (let second = 1; second <= 28; second++) {
      await pass(1000)
      seen.push(isPassing())
    }
    expect(seen.slice(1)).not.toContain(true)
    await pass(2000 - passMs / 4)
    expect(isPassing()).toBe(true)
    expect(gridsDrawn).toBe(drawn)
  })

  it('comes no sooner for tiles that were scrolled away and back', async () => {
    const shown = makeMutable(true)
    await render(<Tiles shown={shown} />)
    await pass(restMs + passMs)
    await setShown(shown, false)
    await pass(5000)
    await setShown(shown, true)
    await pass(restMs + middleOfPass)
    expect(isPassing()).toBe(false)
    await pass(sectionsEveryMs - passMs - 5000 - restMs)
    expect(isPassing()).toBe(true)
  })

  it('skips the lights that were due while the tiles were away, and stops one that was passing', async () => {
    const shown = makeMutable(true)
    await render(<Tiles shown={shown} />)
    await pass(restMs + middleOfPass)
    expect(isPassing()).toBe(true)
    await setShown(shown, false)
    const seen: boolean[] = []
    for (let second = 0; second < 40; second++) {
      await pass(1000)
      seen.push(isPassing())
    }
    expect(seen).not.toContain(true)
  })

  it.each([
    ['while another page is open', false, false],
    ['with reduced motion', true, true],
  ])('never comes %s', async (_when, isPageOpen, isStill) => {
    jest.mocked(useReducedMotion).mockReturnValue(isStill)
    await render(<Tiles shown={makeMutable(true)} isPageOpen={isPageOpen} />)
    await pass(restMs + middleOfPass)
    expect(isPassing()).toBe(false)
  })

  it('lies on the picture alone, inside its round corners, and lets a finger through to the section', async () => {
    await render(<Tiles shown={makeMutable(true)} />)
    const [cars] = glows()
    expect(cars.props.pointerEvents).toBe('none')
    expect(StyleSheet.flatten(cars.parent?.props.style)).toMatchObject({ height: 90, borderRadius: 20, overflow: 'hidden' })
    expect(placeOf(cars)).toBeCloseTo(-CARS_WIDTH)
    await fireEvent.press(screen.getByTestId('home-tile-cars'))
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ id: 'cars' }))
  })
})

describe("the light over the app's name", () => {
  const { passMs, restMs, sectionsEveryMs } = GLOW
  const Top = ({ shown }: { shown: SharedValue<boolean> }) => (
    <HomeMotion picksShown={NEVER} bannersShown={NEVER} tilesShown={shown} isPageOpen>
      <Profiler id="name" onRender={() => (namesDrawn += 1)}>
        <HomeWordmark />
      </Profiler>
      <CategoryGrid onOpen={open} />
    </HomeMotion>
  )
  let namesDrawn: number
  const light = () => screen.getByTestId('home-name-glow', HIDDEN)
  const nameAt = () => movedBy('home-name-glow').translateX / HOME.header.nameWidth

  beforeEach(() => {
    namesDrawn = 0
  })

  it("comes with the one over the sections' pictures, every 30 seconds, and never draws the name again", async () => {
    await render(<Top shown={makeMutable(true)} />)
    const [tile] = screen.getAllByTestId('home-tile-glow', HIDDEN)
    const tilePlace = (): number => tile.props.jestAnimatedStyle.value.transform[0].translateX
    const tileWidth = -tilePlace()
    expect(nameAt()).toBe(-1)
    const drawn = namesDrawn
    await pass(restMs + passMs / 2)
    expect(Math.abs(nameAt())).toBeLessThan(0.25)
    expect(nameAt()).toBeCloseTo(tilePlace() / tileWidth)

    await pass(passMs)
    expect(Math.abs(nameAt())).toBeCloseTo(1)
    await pass(sectionsEveryMs - passMs)
    expect(Math.abs(nameAt())).toBeLessThan(0.25)
    expect(namesDrawn).toBe(drawn)
  })

  it("is the page's own colour all through, so it shows on the letters and not on the page round them", async () => {
    await render(<Top shown={makeMutable(true)} />)
    const [drawn] = light().children
    const colors: number[] = typeof drawn === 'string' ? [] : drawn.props.colors
    /** A color as the phone gets it: how much it covers, then red, green and blue. */
    const [covers, paint] = [(color: number) => color >>> 24, (color: number) => color & 0xffffff]
    const page = paint(Number(processColor(Colors.page)))
    expect(colors.map(paint)).toEqual([page, page, page])
    expect(colors.map((color) => covers(color) > 0)).toEqual([false, true, false])
  })

  it('stays inside the box of the name, and is not there without the page that moves it', async () => {
    const top = await render(<Top shown={makeMutable(true)} />)
    expect(StyleSheet.flatten(light().parent?.props.style).overflow).toBe('hidden')
    expect(light().props.pointerEvents).toBe('none')
    await top.unmount()
    await render(<HomeWordmark />)
    expect(screen.getByRole('header', { name: 'سوق ون' })).toBeTruthy()
    expect(screen.queryByTestId('home-name-glow', HIDDEN)).toBeNull()
  })
})
