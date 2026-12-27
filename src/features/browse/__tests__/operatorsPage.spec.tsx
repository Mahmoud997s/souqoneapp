import { router } from 'expo-router'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { useAuthStore } from '../../../store/authStore'
import { OPERATORS } from '../sections/operators/operatorsSection'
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
const waitForQuestion = (query: object) =>
  waitFor(() => {
    const { page: _page, limit: _limit, ...last } = listQuestions().at(-1) ?? {}
    expect(JSON.parse(JSON.stringify(last))).toEqual(query)
  })
const MY_CARD = { id: 'mine', status: 'ACTIVE', hiddenByModeration: false, hiddenByOwnerStatus: false }

const signIn = () => useAuthStore.setState({ isLoggedIn: true })
async function open() {
  await openPage(OPERATORS)
  await screen.findByLabelText(/مشغل 1/)
}

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  resetServer()
  mockLink.params = {}
  useAuthStore.setState({ isLoggedIn: false, user: null })
})
afterEach(() => {
  closeClient()
  jest.useRealTimers()
})

describe('the operators page', () => {
  it('draws people on their own cards, and each opens its page', async () => {
    await open()
    expect(screen.getAllByTestId('operator-card')).toHaveLength(3)
    expect(screen.getByTestId('browse-count').props.children).toContain('مشغّلين')
    await fireEvent.press(screen.getByLabelText(/مشغل 2/))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/operators/[id]', params: { id: 'operator-2' } })
  })

  it('while they come, four cards of their shape stand in their place', async () => {
    browseServer.answerTo = () => new Promise(() => {})
    await openPage(OPERATORS)
    expect(screen.getAllByTestId('operator-card-skeleton')).toHaveLength(4)
  })

  it('a circle asks for one role, and the last one leads back to the machines', async () => {
    await open()
    await tap('browse-circle-DRIVER')
    await waitForQuestion({ operatorType: 'DRIVER' })
    await fireEvent.press(screen.getByRole('link', { name: 'معدات' }))
    expect(router.dismissTo).toHaveBeenCalledWith('/equipment/browse')
  })

  it('the quick bar: a day’s wage by ranges, and who takes work now by a tap', async () => {
    await open()
    await measureTop({ circlesTop: 240, resultsTop: 600 })
    await scrollTo(300)
    expect(within(screen.getByTestId('browse-pill-rate')).getByText('الأجر')).toBeTruthy()
    await tap('browse-pill-rate')
    await fireEvent.press(screen.getByText('25 إلى 40 ر.ع'))
    await waitForQuestion({ minDailyRate: 25, maxDailyRate: 40 })
    await tap('browse-pill-availableNow')
    await waitForQuestion({ minDailyRate: 25, maxDailyRate: 40, availableNow: true })
  })

  it('the filters’ sheet names each filter in full, and its chip is short', async () => {
    await open()
    await tap('browse-filters')
    for (const name of ['الدور', 'المعدة اللي يشغّلها', 'سنوات الخبرة', 'الأجر اليومي']) expect(screen.getByText(name)).toBeTruthy()
    expect(within(screen.getByTestId('browse-switch-negotiable')).getByText('أجر قابل للتفاوض')).toBeTruthy()
    await tap('browse-switch-negotiable')
    await tap('browse-show')
    await waitForQuestion({ isPriceNegotiable: true })
    expect(within(screen.getByTestId('browse-chip-negotiable')).getByText('قابل للتفاوض')).toBeTruthy()
  })

  it('with nobody in it, the directory asks for the first one', async () => {
    browseServer.answerTo = () => 0
    await openPage(OPERATORS)
    expect(await screen.findByText('ما شي مشغّلين في الدليل الحين')).toBeTruthy()
    expect(screen.queryByTestId('operators-join')).toBeNull()
    await fireEvent.press(screen.getByText('سجّل كمشغّل'))
    expect(router.push).toHaveBeenCalledWith('/(auth)/login?redirect=%2Fequipment%2Foperators%2Fadd')
  })

  it('the first question is open; another one opens its answer and closes the one before it', async () => {
    await open()
    const free = 'التسجيل ببلاش؟'
    expect(screen.getByText(/دوّر على مشغّل ولا سايق/)).toBeTruthy()
    await fireEvent.press(screen.getByText(free))
    expect(screen.queryByText(/دوّر على مشغّل ولا سايق/)).toBeNull()
    expect(screen.getByText(/تسوّي بطاقتك/)).toBeTruthy()
    await fireEvent.press(screen.getByText(free))
    expect(screen.queryByText(/تسوّي بطاقتك/)).toBeNull()
  })
})

describe('the reader’s own place in the directory', () => {
  it('a guest is asked to register, and signs in on the way', async () => {
    await open()
    expect(browseServer.asked.map(({ path }) => path)).not.toContain('/operators/my')
    await tap('operators-join')
    expect(router.push).toHaveBeenCalledWith('/(auth)/login?redirect=%2Fequipment%2Foperators%2Fadd')
  })

  it('who has no card is asked at the top and at the end, and goes straight to the form', async () => {
    signIn()
    await open()
    await fireEvent.press(await screen.findByTestId('operators-join'))
    await tap('browse-banner')
    expect(jest.mocked(router.push).mock.calls).toEqual([['/equipment/operators/add'], ['/equipment/operators/add']])
  })

  it('who has a card sees that it is shown, edits it, and is not asked again', async () => {
    browseServer.myOperators = [MY_CARD]
    signIn()
    await open()
    expect(await screen.findByText('بطاقتك باينة في الدليل')).toBeTruthy()
    expect(screen.queryByTestId('operators-join')).toBeNull()
    expect(screen.queryByTestId('browse-banner')).toBeNull()
    await tap('operators-my-card-open')
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/operators/edit/[id]', params: { id: 'mine' } })
  })

  it.each([
    ['the admins hid', { hiddenByModeration: true }],
    ['its owner’s account hides', { hiddenByOwnerStatus: true }],
    ['that is not published', { status: 'SUSPENDED' }],
  ])('a card %s is not said to be shown', async (_case, why) => {
    browseServer.myOperators = [{ ...MY_CARD, ...why }]
    signIn()
    await open()
    expect(await screen.findByText('بطاقتك ما باينة في الدليل')).toBeTruthy()
    await tap('operators-my-card-open')
    expect(router.push).toHaveBeenCalledWith('/profile/my-listings')
  })

  it('until the server says, neither stands there; if it cannot, the way in does', async () => {
    let fail: (why: Error) => void = () => {}
    browseServer.myOperators = new Promise((_, reject) => (fail = reject))
    signIn()
    await open()
    expect(screen.getByTestId('operators-lead-waiting')).toBeTruthy()
    expect(screen.queryByTestId('operators-join')).toBeNull()
    await act(async () => fail(new Error('no answer')))
    expect(await screen.findByTestId('operators-join')).toBeTruthy()
  })
})
