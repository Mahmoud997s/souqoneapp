import { AppState, BackHandler, I18nManager, Keyboard, ScrollView } from 'react-native'
import { router } from 'expo-router'
import { act, fireEvent, screen, within } from '@testing-library/react-native'
import { onlineManager } from '@tanstack/react-query'
import { useSearchHistoryStore } from '../../../store/searchHistoryStore'
import { refusedBy } from '../../../__tests__/helpers/backendContract'
import { measureTop, scrollTo } from '../../browse/__tests__/browseList'
import { failures, listQuestions, resetServer } from '../../browse/__tests__/browseServer'
import { trackFeedEvent } from '../../home/events/feedEventsQueue'
import { closeClient, drawAgain, openSearch } from './openSearch'
import { asked, resetSearchServer, searchServer, SECTIONS_ANSWER } from './searchServer'

const mockLink: { params: Record<string, string> } = { params: {} }

jest.mock('../../../api/client', () => ({
  TIMEOUT_LIST_SEARCH_MS: 15_000,
  apiClient: { get: (...ask: [string]) => jest.requireActual('./searchServer').answerGet(...ask) },
}))
jest.mock('../../home/events/feedEventsQueue', () => ({ trackFeedEvent: jest.fn() }))
jest.mock('@shopify/flash-list', () => jest.requireActual('../../browse/__tests__/browseList').flashListOfViews())
jest.mock('react-native-reanimated', () => {
  const mocked = jest.requireActual('../../../__tests__/helpers/reanimatedOnTestEvents').reanimatedOnTestEvents()
  // The words the search bar writes by itself have a test of their own.
  return { ...mocked, useReducedMotion: () => true }
})
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react')
  return {
    ...jest.requireActual('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock(),
    useLocalSearchParams: () => mockLink.params,
    // The tab has the screen while it is tested.
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  }
})

Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })

const pass = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms))
/** Long enough for the suggestions, the count and a stopped scroll to settle. */
const rest = () => pass(1000)
const tap = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID))
  await rest()
}
/** The quick filters come in once the page has scrolled down. */
const tapPill = async (key: string) => {
  await scrollTo(600)
  await rest()
  await tap(`browse-pill-${key}`)
}
const field = () => screen.getByTestId('browse-search')
const write = async (text: string) => {
  await fireEvent(field(), 'focus')
  await fireEvent.changeText(field(), text)
  await rest()
}
/** A phone takes the field's focus away when the words are sent, and when the keyboard is put away. */
const leaveField = () => fireEvent(field(), 'blur')
const send = async () => {
  await fireEvent(field(), 'submitEditing')
  await leaveField()
  await rest()
}
const isChosen = (id: string) => screen.getByTestId(`search-section-${id}`).props.accessibilityState.selected
const headings = () => screen.queryAllByTestId(/^search-peek-/).map(({ props }) => props.testID)
const lastOf = (path: string) => asked(path).at(-1)
const dismiss = jest.spyOn(Keyboard, 'dismiss')
let back: () => boolean | null | undefined

beforeEach(async () => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    back = () => handler({} as never)
    return { remove: jest.fn() }
  })
  resetServer()
  resetSearchServer()
  mockLink.params = {}
  onlineManager.setOnline(true)
  await useSearchHistoryStore.getState().clear()
})
afterEach(() => {
  closeClient()
  jest.useRealTimers()
})

const open = async () => {
  await openSearch()
  await rest()
}
const pressBack = async () => {
  let isTaken: boolean | null | undefined
  await act(async () => {
    isTaken = back()
  })
  await rest()
  return isTaken
}

describe('«all» as the tab opens', () => {
  beforeEach(open)

  it('asks once for two ads of each section, and draws the sections that have ads with their real totals', () => {
    expect(asked('/search')).toEqual([{ view: 'sections', limit: 2 }])
    expect(listQuestions()).toEqual([])
    expect(isChosen('all')).toBe(true)
    expect(headings()).toEqual(['search-peek-cars', 'search-peek-parts'])
    expect(within(screen.getByTestId('search-peek-cars')).getByText('سيارات (7)')).toBeTruthy()
    expect(screen.getByTestId('browse-count').props.children).toBe('9 نتائج')
  })

  it('offers the rest only of a section that has more than it shows', () => {
    expect(screen.getByTestId('search-view-all-cars')).toBeTruthy()
    expect(screen.getByTestId('search-view-all-in-cars')).toBeTruthy()
    expect(screen.queryByTestId('search-view-all-parts')).toBeNull()
  })

  it('an ad opens its own page', async () => {
    await fireEvent.press(screen.getByLabelText(/سيارة 1/))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cars/[id]', params: { id: 'listings-1' } })
  })

  it('«عرض الكل» opens the section’s own page, and Android’s back returns', async () => {
    await tap('search-view-all-in-cars')
    expect(isChosen('cars')).toBe(true)
    expect(listQuestions()).toEqual([{ page: 1, limit: 20 }])
    expect(screen.getByTestId('browse-circles')).toBeTruthy()
    expect(screen.queryByTestId('browse-back')).toBeNull()

    expect(await pressBack()).toBe(true)
    expect(isChosen('all')).toBe(true)
    expect(await pressBack()).toBe(false)
  })
})

it.each([
  ['no sections', { items: [] }],
  ['a section with no total', { sections: [{ entityType: 'listings', items: [] }] }],
  ['a section with no ads list', { sections: [{ entityType: 'listings', total: 3 }] }],
])('an answer with %s says so, and never draws an empty page', async (_case, answer) => {
  searchServer.sections = answer
  await open()
  expect(headings()).toEqual([])
  expect(screen.getByTestId('browse-error-server')).toBeTruthy()
})

it('a failure says so, and trying again brings the sections', async () => {
  searchServer.sections = failures.server()
  await open()
  expect(screen.getByTestId('browse-error-server')).toBeTruthy()
  searchServer.sections = SECTIONS_ANSWER
  await tap('browse-retry')
  expect(headings()).toEqual(['search-peek-cars', 'search-peek-parts'])
})

describe('writing', () => {
  beforeEach(open)

  it('asks only for suggestions until the words are sent', async () => {
    await write('كام')
    expect(asked('/search')).toHaveLength(1)
    expect(asked('/search/autocomplete')).toEqual([{ q: 'كام', limit: 6 }])
    const rows = screen.getAllByTestId('search-suggestion')
    expect(rows).toHaveLength(2)
    expect(within(rows[1]!).getByText('قطع غيار')).toBeTruthy()

    await send()
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, q: 'كام' })
    expect(screen.queryByTestId('search-suggestions')).toBeNull()
    expect(dismiss).toHaveBeenCalled()
    expect(useSearchHistoryStore.getState().terms).toEqual(['كام'])
    // «all» names no section, so the home learns nothing from it.
    expect(trackFeedEvent).not.toHaveBeenCalled()
  })

  it('the pinned search, once the page has scrolled, suggests too', async () => {
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await scrollTo(300)
    await rest()
    // Hidden from a screen reader until it has come in, which only the phone's own frames do.
    const pinned = screen.getByTestId('browse-pinned-search', { includeHiddenElements: true })
    await fireEvent(pinned, 'focus')
    await fireEvent.changeText(pinned, 'كام')
    await rest()
    expect(screen.getAllByTestId('search-suggestion')).toHaveLength(2)
  })

  it('suggestions start from the second letter', async () => {
    await write('ك')
    expect(asked('/search/autocomplete')).toEqual([])
    expect(screen.queryByTestId('search-suggestion-typed')).toBeNull()

    await write('كا')
    expect(asked('/search/autocomplete')).toEqual([{ q: 'كا', limit: 6 }])
  })

  it('a tapped suggestion is sent', async () => {
    await write('كام')
    await fireEvent.press(screen.getAllByTestId('search-suggestion')[0]!)
    expect(dismiss).toHaveBeenCalled()
    await leaveField()
    await rest()
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, q: 'كامري 2020 نظيفة' })
    expect(screen.queryByTestId('search-suggestions')).toBeNull()
    expect(field().props.value).toBe('كامري 2020 نظيفة')
  })

  it('the words as written can be sent from the first row', async () => {
    await write('  باترول ')
    await tap('search-suggestion-typed')
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, q: 'باترول' })
  })

  it('emptying the field takes the words off the ads', async () => {
    await write('كام')
    await send()
    await write('')
    expect(screen.getByTestId('search-peek-cars')).toBeTruthy()
    expect(field().props.value).toBe('')
  })

  it('failed suggestions say so and can be asked again', async () => {
    searchServer.suggestions = () => failures.server()
    await write('كام')
    expect(screen.getByTestId('search-suggestions-error')).toBeTruthy()
    searchServer.suggestions = () => []
    await tap('search-suggestions-retry')
    expect(screen.queryByTestId('search-suggestions-error')).toBeNull()
  })

  it('while the suggestions come, the panel says so', async () => {
    searchServer.suggestions = () => new Promise(() => {})
    await write('كام')
    expect(screen.getByTestId('search-suggestions-loading')).toBeTruthy()
  })

  it('Android’s back leaves the writing first', async () => {
    await write('كام')
    expect(await pressBack()).toBe(true)
    expect(screen.queryByTestId('search-suggestions')).toBeNull()
    expect(dismiss).toHaveBeenCalled()
  })

  it('leaving the field closes the panel', async () => {
    await write('كام')
    await fireEvent(field(), 'blur')
    expect(screen.queryByTestId('search-suggestions')).toBeNull()
  })
})

describe('the words searched before', () => {
  beforeEach(async () => {
    await useSearchHistoryStore.getState().add('لاندكروزر')
    await useSearchHistoryStore.getState().add('حفار')
    await open()
  })

  it('stand on «all» while nothing is asked, and a tap sends one', async () => {
    await tap('search-recent-لاندكروزر')
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, q: 'لاندكروزر' })
    expect(screen.queryByTestId('search-recent')).toBeNull()
  })

  it('one can be taken off, and all of them', async () => {
    await tap('search-recent-remove-حفار')
    expect(useSearchHistoryStore.getState().terms).toEqual(['لاندكروزر'])
    await tap('search-recent-clear')
    expect(screen.queryByTestId('search-recent')).toBeNull()
  })

  it('stand under the search of a section while it is written in', async () => {
    await tap('search-section-parts')
    expect(screen.queryByTestId('search-recent')).toBeNull()
    await write('')
    expect(within(screen.getByTestId('search-suggestions')).getByTestId('search-recent')).toBeTruthy()
  })
})

describe('a section of the search', () => {
  beforeEach(open)

  it('keeps the words, asks its own list for them, and suggests from itself', async () => {
    await write('كامري')
    await send()
    await tap('search-section-cars')
    expect(listQuestions()).toEqual([{ page: 1, limit: 20, search: 'كامري' }])
    expect(field().props.value).toBe('كامري')

    await write('كامري 2')
    expect(lastOf('/search/autocomplete')).toEqual({ q: 'كامري 2', limit: 6, entityType: 'listings' })
    // Where one section answers, its name on every row says nothing.
    expect(within(screen.getAllByTestId('search-suggestion')[0]!).queryByText('سيارات')).toBeNull()
  })

  it('tells the home about a sent search and a changed filter, and not about what it opened with', async () => {
    await tap('search-section-cars')
    expect(trackFeedEvent).not.toHaveBeenCalled()
    await write('كامري')
    await send()
    expect(trackFeedEvent).toHaveBeenLastCalledWith({ type: 'search', section: 'cars', query: 'كامري' })

    await tap('browse-circle-RENTAL')
    expect(trackFeedEvent).toHaveBeenCalledTimes(1)
    await tapPill('governorate')
    await tap('browse-option-2')
    await tap('browse-option-20')
    expect(trackFeedEvent).toHaveBeenLastCalledWith({
      type: 'filter_apply',
      section: 'cars',
      filters: { governorateId: 2, wilayaId: 20 },
    })
  })

  it('the quick filters name it, and offer the others', async () => {
    await tap('search-section-parts')
    await tapPill('section')
    await tap('browse-option-buses')
    expect(isChosen('buses')).toBe(true)
    expect(screen.queryByTestId('search-section-sheet')).toBeNull()
  })
})

describe('the chosen section, in a row of seven', () => {
  // As an Arabic phone lays it out: «all» at the right, so the row opens 440 points from its left.
  const PLACES = { all: 700, cars: 620, equipment: 300, operators: 16 }
  let arabic: jest.ReplaceProperty<boolean>
  let scrolled: jest.SpyInstance
  beforeEach(() => {
    arabic = jest.replaceProperty(I18nManager, 'isRTL', true)
    scrolled = jest.spyOn(ScrollView.prototype, 'scrollTo')
  })
  afterEach(() => {
    arabic.restore()
    scrolled.mockRestore()
  })

  const layout = (x: number, width: number) => ({ nativeEvent: { layout: { x, y: 0, width, height: 36 } } })
  /** What the phone tells the row and its chosen section once they are drawn, and where the row then stands. */
  const standsFor = async (id: keyof typeof PLACES) => {
    const row = screen.getByTestId('search-switcher')
    await fireEvent(row, 'layout', layout(0, 360))
    await fireEvent(row, 'contentSizeChange', 800, 36)
    await fireEvent(screen.getByTestId(`search-section-${id}`), 'layout', layout(PLACES[id], 60))
    return scrolled.mock.lastCall?.[0].x
  }

  it('«all» and a section near it leave the row at its start', async () => {
    await open()
    expect(await standsFor('all')).toBe(440)
    await tap('search-view-all-in-cars')
    expect(await standsFor('cars')).toBe(440)
  })

  it('is in view when pressed in the row', async () => {
    await open()
    await tap('search-section-operators')
    expect(await standsFor('operators')).toBe(0)
  })

  it('is in view when chosen from the quick filters’ sheet', async () => {
    await open()
    await tapPill('section')
    await tap('browse-option-operators')
    expect(await standsFor('operators')).toBe(0)
  })

  it('is in view when a link names it', async () => {
    mockLink.params = { category: 'equipment' }
    await open()
    expect(await standsFor('equipment')).toBe(284)
  })
})

describe('the filters of «all»', () => {
  it('go to the server under its own names, and nothing else does', async () => {
    mockLink.params = { governorateId: '2', wilayaId: '20' }
    await open()
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, governorateId: 2, wilayaId: 20 })

    await tapPill('deal')
    await tap('browse-option-RENTAL')
    await tapPill('condition')
    await tap('browse-option-USED')
    await tapPill('sort')
    await tap('browse-option-priceLow')
    const last = lastOf('/search')
    expect(last).toEqual({
      view: 'sections',
      limit: 2,
      governorateId: 2,
      wilayaId: 20,
      dealType: 'RENTAL',
      condition: 'USED',
      sortBy: 'price:asc',
    })
    expect(refusedBy('search', last!)).toEqual([])
    expect(trackFeedEvent).not.toHaveBeenCalled()
  })

  it('another section keeps the place and drops the rest', async () => {
    mockLink.params = { governorateId: '2' }
    await open()
    await tapPill('condition')
    await tap('browse-option-NEW')
    await tap('search-section-cars')
    expect(listQuestions().at(-1)).toEqual({ page: 1, limit: 20, governorateId: 2 })
  })
})

describe('a link to the tab', () => {
  it('opens the section it names, with its words', async () => {
    mockLink.params = { category: 'parts', q: 'فرامل' }
    await open()
    expect(isChosen('parts')).toBe(true)
    expect(listQuestions()).toEqual([{ page: 1, limit: 20, search: 'فرامل' }])
    expect(asked('/search')).toEqual([])
  })

  it('a section the app does not have is «all»', async () => {
    mockLink.params = { category: 'jobs', q: 'سائق' }
    await open()
    expect(isChosen('all')).toBe(true)
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, q: 'سائق' })
  })

  it.each([
    ['words alone', { q: 'كامري' }, { q: 'كامري' }],
    ['a place alone', { governorateId: '2' }, { governorateId: 2 }],
  ])('a later link with %s asks «all» for them', async (_what, params: Record<string, string>, narrowed) => {
    await open()
    mockLink.params = params
    await drawAgain()
    await rest()
    expect(lastOf('/search')).toEqual({ view: 'sections', limit: 2, ...narrowed })
  })

  it('a later link asks anew, and coming back with none changes nothing', async () => {
    await open()
    mockLink.params = { category: 'cars' }
    await drawAgain()
    await rest()
    expect(isChosen('cars')).toBe(true)
    mockLink.params = {}
    await drawAgain()
    await rest()
    expect(isChosen('cars')).toBe(true)
  })
})
