import { AppState, I18nManager, Linking, ScrollView, type AppStateStatus } from 'react-native'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { at, phone, resetPhone } from '../../../__tests__/helpers/fakePhone'
import { SERVICES } from '../sections/services/servicesSection'
import { listQuestions, resetServer } from './browseServer'
import { measureTop, scrollTo } from './browseList'
import { closeClient, openPage } from './openPage'

const mockLink: { params: Record<string, string> } = { params: {} }

jest.mock('expo-location', () => jest.requireActual('../../../__tests__/helpers/fakePhone').expoLocation)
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
const tapWhenThere = async (testID: string) => fireEvent.press(await screen.findByTestId(testID))
const chips = () => screen.queryAllByTestId(/^browse-chip-/).map(({ props }) => props.testID)
const isOn = (testID: string) => screen.getByTestId(testID).props.accessibilityState.selected
const waitForQuestion = (query: object) =>
  waitFor(() => {
    const { page: _page, limit: _limit, ...last } = listQuestions().at(-1) ?? {}
    expect(JSON.parse(JSON.stringify(last))).toEqual(query)
  })
/** The quick filters take touches once the page has scrolled. */
async function showQuickBar() {
  await measureTop({ circlesTop: 240, resultsTop: 600 })
  await scrollTo(300)
}
const NEAR_SEEB = { latitude: 23.61, longitude: 58.47, radiusKm: 10 }
const IN_SEEB = at(23.6123, 58.4689)

let tellAppState: (state: AppStateStatus) => void

beforeEach(async () => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  resetServer()
  resetPhone({ takeReading: async () => IN_SEEB })
  mockLink.params = {}
  const listeners: ((state: AppStateStatus) => void)[] = []
  tellAppState = (state) => listeners.forEach((listen) => listen(state))
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listen) => {
    listeners.push(listen)
    return { remove: () => void listeners.splice(listeners.indexOf(listen), 1) }
  })
  jest.spyOn(Linking, 'openSettings').mockResolvedValue()
  await openPage(SERVICES)
  await screen.findByLabelText(/خدمة 1/)
})
afterEach(() => {
  closeClient()
  jest.restoreAllMocks()
  jest.useRealTimers()
})

describe('the services page', () => {
  it('has one order, so it offers none', async () => {
    expect(screen.queryByTestId('browse-sort')).toBeNull()
    await tap('browse-filters')
    expect(screen.queryByText('الترتيب')).toBeNull()
    expect(screen.queryByTestId('browse-more-filters')).toBeNull()
  })

  it('a circle asks for one kind of provider, and lights up in place of a chip', async () => {
    await tap('browse-circle-MOBILE')
    await waitForQuestion({ providerType: 'MOBILE' })
    expect([isOn('browse-circle-MOBILE'), chips()]).toEqual([true, []])
  })

  it('specialties are chosen side by side, said together, and leave with the service they are of', async () => {
    await tap('browse-tile-CLEANING')
    await tap('browse-tab-specialties')
    await tap('browse-tile-STEAM_WASH')
    await tap('browse-tile-PPF_PROTECTION')
    await waitForQuestion({ serviceType: 'CLEANING', specializations: ['STEAM_WASH', 'PPF_PROTECTION'] })
    expect(within(screen.getByTestId('browse-chip-specialties')).getByText('تخصصين')).toBeTruthy()
    expect(screen.queryByTestId('browse-tile-HYDRAULIC_FLATBED')).toBeNull()
    await tap('browse-tab-serviceType')
    await tap('browse-tile-TOWING')
    await waitForQuestion({ serviceType: 'TOWING' })
  })

  it('the pictures open at the first of them, and again once they are of another service', async () => {
    jest.replaceProperty(I18nManager, 'isRTL', true)
    const scroll = jest.spyOn(ScrollView.prototype, 'scrollTo')
    const measureTiles = async (width: number) => {
      const row = screen.getByTestId('browse-tiles')
      await fireEvent(row, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 60 } } })
      await fireEvent(row, 'contentSizeChange', width, 60)
    }
    await tap('browse-tile-CLEANING')
    await tap('browse-tab-specialties')
    await measureTiles(700)
    expect(scroll).toHaveBeenLastCalledWith({ x: 310, animated: false })

    await fireEvent(screen.getByTestId('browse-tiles'), 'scrollBeginDrag')
    await tap('browse-chip-serviceType')
    await measureTiles(1290)
    expect(scroll).toHaveBeenLastCalledWith({ x: 900, animated: false })
  })

  it('from the quick bar, the page waits for the list of specialties to be confirmed', async () => {
    await showQuickBar()
    await tap('browse-pill-specialties')
    await tap('browse-option-STEAM_WASH')
    await tap('browse-option-PPF_PROTECTION')
    expect(listQuestions()).toHaveLength(1)
    await fireEvent.press(screen.getByText('تأكيد (2)'))
    await waitForQuestion({ specializations: ['STEAM_WASH', 'PPF_PROTECTION'] })
  })

  it('«الكل» takes every specialty off', async () => {
    await tap('browse-filters')
    await tap('browse-pick-specialties')
    await tap('browse-option-STEAM_WASH')
    await tap('browse-option-any')
    await tap('browse-confirm')
    await tap('browse-show')
    expect(listQuestions()).toHaveLength(1)
  })

  it('open now is a tap on and a tap off', async () => {
    await showQuickBar()
    await tap('browse-pill-openNow')
    await waitForQuestion({ isOpenNow: true })
    expect(screen.queryByTestId('browse-pill-openNow-clear')).toBeNull()
    await tap('browse-pill-openNow')
    await waitForQuestion({})
  })

  it('a switch of the filters’ sheet waits with the others for the button', async () => {
    await tap('browse-filters')
    await tap('browse-switch-comesToYou')
    expect(screen.getByTestId('browse-switch-comesToYou').props.accessibilityState.checked).toBe(true)
    expect(listQuestions()).toHaveLength(1)
    await tap('browse-show')
    await waitForQuestion({ isHomeService: true })
  })
})

describe('near me', () => {
  const openPlaces = async () => {
    await showQuickBar()
    await tap('browse-pill-governorate')
  }
  const settle = () => act(async () => {})

  it('asks for the phone’s place once, sends it to about a kilometre, and says so on the page', async () => {
    await openPlaces()
    await tap('browse-near')
    await waitForQuestion(NEAR_SEEB)
    expect(phone.questions).toBe(1)
    expect(screen.queryByTestId('browse-picker-sheet')).toBeNull()
    expect(within(screen.getByTestId('browse-chip-nearMe')).getByText('الأقرب لي (10 كم)')).toBeTruthy()
    await tap('browse-pill-governorate-clear')
    await waitForQuestion({})
  })

  it('a governorate takes its place, and it a governorate’s', async () => {
    await openPlaces()
    await tap('browse-near')
    await waitForQuestion(NEAR_SEEB)
    await tap('browse-pill-governorate')
    await tapWhenThere('browse-option-2')
    await tapWhenThere('browse-option-20')
    await waitForQuestion({ governorateId: 2, wilayaId: 20 })
    await tap('browse-pill-governorate')
    expect(await screen.findByText('ظفار، صلالة')).toBeTruthy()
    await tap('browse-near')
    await waitForQuestion(NEAR_SEEB)
  })

  it('refused for good: the row leads to the settings, and coming back allowed turns it on', async () => {
    resetPhone({ permission: 'denied', canAskAgain: false, takeReading: async () => IN_SEEB })
    await openPlaces()
    await settle()
    expect(screen.getByText('إذن الموقع مقفول')).toBeTruthy()
    await tap('browse-near-action')
    expect(Linking.openSettings).toHaveBeenCalledTimes(1)
    phone.permission = 'granted'
    await act(async () => tellAppState('active'))
    await waitForQuestion(NEAR_SEEB)
  })

  it('a place that cannot be found is said, and looked for again', async () => {
    resetPhone({ permission: 'granted' })
    await openPlaces()
    await tap('browse-near')
    expect(await screen.findByText('ما قدرنا نعرف موقعك')).toBeTruthy()
    expect(listQuestions()).toHaveLength(1)
    phone.takeReading = async () => IN_SEEB
    await tap('browse-near-action')
    await waitForQuestion(NEAR_SEEB)
  })

  it('a place that comes after the reader has left the sheet changes nothing', async () => {
    let answer: (place: typeof IN_SEEB) => void = () => {}
    resetPhone({ permission: 'granted', takeReading: () => new Promise((resolve) => (answer = resolve)) })
    await openPlaces()
    await tap('browse-near')
    await tap('browse-picker-close')
    await act(async () => answer(IN_SEEB))
    expect([listQuestions().length, chips()]).toEqual([1, []])
  })

  it('in the filters’ sheet it waits with the others, and the governorate waits for it', async () => {
    await tap('browse-filters')
    await tap('browse-switch-openNow')
    await tap('browse-near')
    await waitFor(() => expect(screen.getByTestId('browse-near').props.accessibilityState.checked).toBe(true))
    expect(screen.getByTestId('browse-switch-openNow').props.accessibilityState.checked).toBe(true)
    expect(screen.getByTestId('browse-pick-governorate').props.accessibilityState.disabled).toBe(true)
    expect(listQuestions()).toHaveLength(1)
    await tap('browse-show')
    await waitForQuestion({ ...NEAR_SEEB, isOpenNow: true })
  })

  it('in the filters’ sheet, what is wrong is said only once the switch is tapped', async () => {
    resetPhone({ isLocationOn: false })
    await tap('browse-filters')
    await settle()
    expect(screen.getByText('يبغى إذن الموقع')).toBeTruthy()
    await tap('browse-near')
    expect(await screen.findByText('خدمة الموقع مقفولة')).toBeTruthy()
    expect(phone.questions).toBe(0)
  })
})
