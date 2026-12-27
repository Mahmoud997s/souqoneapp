import React from 'react'
import { AppState, Linking, Platform, type AppStateStatus } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { toastService } from '../../../store/toastStore'
import { homeFeedApi } from '../api/homeFeed'
import type { HomeFeedLocation, HomeFeedLocationParams } from '../api/homeFeedTypes'
import { homeArea, homeLocationLabel, placeName } from '../location/homeLocationLabel'
import { HOME_LOCATION_STORAGE_KEY, parseSaved, useHomeLocationStore } from '../location/homeLocationStore'
import { PHONE_POINT_TIMEOUT_MS } from '../../../services/location/phoneLocation'
import { HOME_LOCATION_MAX_AGE_MS, useHomeLocation } from '../location/useHomeLocation'
import { HOME_LOCATION_INTRO_DELAY_MS } from '../location/useLocationSheet'
import { at, phone, resetPhone } from './fakePhone'
import { saveHomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { card, httpError, page } from './fixtures'

jest.mock('expo-location', () => jest.requireActual('./fakePhone').expoLocation)
jest.mock('../api/homeFeed', () => ({
  ...jest.requireActual('../api/homeFeed'),
  homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() },
}))
jest.mock('../../../store/toastStore', () => ({ toastService: { show: jest.fn() } }))

const SEEB = { wilayaId: 7, wilayaName: 'السيب', governorateId: 1, governorateName: 'مسقط' }
const SALALAH = { wilayaId: 9, wilayaName: 'صلالة', governorateId: 3, governorateName: 'ظفار' }
const NOWHERE = { wilayaId: null, wilayaName: null, governorateId: null, governorateName: null }
const PROFILE: HomeFeedLocation = { source: 'profile', governorateId: 3, governorateName: 'ظفار', wilayaId: null, wilayaName: null }

const MEMBER = { id: 'u1', email: '', username: 'm', role: 'USER', isVerified: true, createdAt: '' } as const

/** The server: a picked wilaya, else the wilaya near the point, else the profile's governorate, else nothing. */
const server = { profile: null as HomeFeedLocation | null, isDown: false, canPlacePoints: true }
function rankedFor(asked: HomeFeedLocationParams): HomeFeedLocation {
  if (asked && 'wilayaId' in asked) return { source: 'manual', ...(asked.wilayaId === 7 ? SEEB : SALALAH) }
  const otherwise: HomeFeedLocation = server.profile ?? { source: 'none', ...NOWHERE }
  if (!asked || !server.canPlacePoints) return otherwise
  if (asked.lat > 23) return { source: 'gps', ...SEEB }
  if (asked.lat > 16) return { source: 'gps', ...SALALAH }
  return { ...otherwise, outsideServiceArea: true }
}
const getFeed = jest.mocked(homeFeedApi.getFeed)
const askedWith = () => getFeed.mock.calls.map(([{ location }]) => location)

const IN_SEEB = at(23.61, 58.47)
const IN_SALALAH = at(17.02, 54.09)
const OUT_OF_OMAN = at(10, 10)

const said = () => jest.mocked(toastService.show).mock.calls.map(([{ title }]) => title)

let client: QueryClient
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

let tellAppState: (state: AppStateStatus) => void
/** The reader comes back to the app. */
const comeBack = () => act(async () => tellAppState('active'))

/** What the reader chose on an earlier open. */
const chosenBefore = (choice: ReturnType<typeof useHomeLocationStore.getState>['choice']) =>
  AsyncStorage.setItem(HOME_LOCATION_STORAGE_KEY, JSON.stringify({ choice, introSeen: true }))
const savedChoice = async () => JSON.parse((await AsyncStorage.getItem(HOME_LOCATION_STORAGE_KEY)) ?? 'null')?.choice

/** Opens the home's place, once the server has answered. */
async function openHome() {
  const hook = await renderHook(() => useHomeLocation(), { wrapper })
  await act(async () => {})
  return hook.result
}
type Home = Awaited<ReturnType<typeof openHome>>
/** Presses "my current location"; the phone may still be looking when this ends. */
const locate = (home: Home) =>
  act(async () => {
    home.current.locate()
  })

beforeEach(async () => {
  jest.clearAllMocks()
  resetPhone()
  Object.assign(server, { profile: null, isDown: false, canPlacePoints: true })
  await AsyncStorage.clear()
  await chosenBefore({ kind: 'none' })
  getFeed.mockReset()
  getFeed.mockImplementation(async ({ location }) => {
    if (server.isDown) throw httpError(400, 'VALIDATION_FAILED')
    return page([], { location: rankedFor(location) })
  })
  useAuthStore.setState({ isLoggedIn: false, user: null })
  useHomeLocationStore.setState({ choice: { kind: 'none' }, introSeen: false, hydrated: false })
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    tellAppState = listener
    return { remove: jest.fn() }
  })
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
})

afterEach(async () => {
  await cleanup()
  jest.useRealTimers()
  jest.restoreAllMocks()
  client.clear()
})

describe('the saved choice', () => {
  it('drops anything it cannot read', () => {
    const none = { choice: { kind: 'none' }, introSeen: false }
    expect(parseSaved(null)).toEqual(none)
    expect(parseSaved('not json')).toEqual(none)
    expect(parseSaved(JSON.stringify({ choice: { kind: 'manual', ...SEEB }, introSeen: true }))).toEqual({
      choice: { kind: 'manual', ...SEEB },
      introSeen: true,
    })
    // A wilaya without its names, or with an id that is not a whole number, is not a place.
    expect(parseSaved(JSON.stringify({ choice: { kind: 'manual', wilayaId: 7 } }))).toEqual(none)
    for (const wrong of [{ wilayaId: '7' }, { governorateId: '1' }, { wilayaName: 7 }, { governorateName: null }]) {
      expect(parseSaved(JSON.stringify({ choice: { kind: 'manual', ...SEEB, ...wrong } }))).toEqual(none)
    }
  })

  it('made while the saved one is still being read, wins', async () => {
    let finishRead: (saved: string) => void = () => {}
    jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(() => new Promise((resolve) => (finishRead = resolve)))
    const reading = useHomeLocationStore.getState().hydrate()
    useHomeLocationStore.getState().setChoice({ kind: 'gps' })
    finishRead(JSON.stringify({ choice: { kind: 'manual', ...SEEB }, introSeen: true }))
    await reading
    expect(useHomeLocationStore.getState().choice).toEqual({ kind: 'gps' })
  })
})

describe('the name of the place', () => {
  it('is the governorate and the wilaya, once when they share a name', () => {
    expect(placeName(SEEB)).toBe('مسقط، السيب')
    expect(placeName({ governorateName: 'مسقط', wilayaName: 'مسقط' })).toBe('مسقط')
    expect(placeName(PROFILE)).toBe('ظفار')
    expect(placeName({ governorateName: ' ', wilayaName: null })).toBe('')
  })

  it('is the picked wilaya, or else what the server said', () => {
    expect(homeLocationLabel({ kind: 'manual', ...SEEB }, PROFILE)).toBe('مسقط، السيب')
    expect(homeLocationLabel({ kind: 'gps' }, PROFILE)).toBe('ظفار')
    expect(homeLocationLabel({ kind: 'none' }, null)).toBe('حدد موقعك')
  })

  it('comes with its ids for the pages the home opens', () => {
    expect(homeArea({ kind: 'manual', ...SEEB }, PROFILE)).toEqual({ governorateId: 1, governorateName: 'مسقط', wilayaId: 7 })
    expect(homeArea({ kind: 'none' }, { source: 'none', ...NOWHERE })).toBeNull()
  })
})

describe('the first open', () => {
  const afterDelay = (ms: number) => act(async () => jest.advanceTimersByTime(ms))
  beforeEach(async () => {
    await AsyncStorage.clear()
    jest.useFakeTimers()
  })

  it('explains once, a moment after the home opens, and asks the phone nothing', async () => {
    const home = await openHome()
    await afterDelay(HOME_LOCATION_INTRO_DELAY_MS - 1)
    expect(home.current.sheet).toBeNull()
    await afterDelay(1)
    expect(home.current.sheet).toBe('intro')
    expect(phone.questions).toBe(0)

    await act(async () => home.current.closeSheet())
    const again = await openHome()
    await afterDelay(HOME_LOCATION_INTRO_DELAY_MS)
    expect(again.current.sheet).toBeNull()
  })

  it('explains nothing to a reader who has already answered the phone', async () => {
    resetPhone({ permission: 'denied', canAskAgain: false })
    const home = await openHome()
    await afterDelay(HOME_LOCATION_INTRO_DELAY_MS)
    expect(home.current.sheet).toBeNull()
  })
})

describe('while the server has not answered', () => {
  beforeEach(() => getFeed.mockReturnValue(new Promise(() => {})))

  it('the button names the place of the last open', async () => {
    saveHomeFeedSnapshot('guest', 'all', page([card('1')], { location: PROFILE }))
    const home = await openHome()
    await waitFor(() => expect(home.current.label).toBe('ظفار'))
  })

  it('and never the place of another account', async () => {
    getFeed.mockResolvedValueOnce(page([], { location: PROFILE }))
    const home = await openHome()
    await waitFor(() => expect(home.current.label).toBe('ظفار'))
    await act(async () => useAuthStore.setState({ user: MEMBER }))
    expect(home.current.label).toBe('حدد موقعك')
  })
})

describe('"my current location"', () => {
  it('allowed: the button says it is looking, then names the wilaya, and only the choice is saved', async () => {
    let giveReading: (fix: typeof IN_SEEB) => void = () => {}
    phone.takeReading = () => new Promise((resolve) => (giveReading = resolve))
    const home = await openHome()
    expect(home.current.label).toBe('حدد موقعك')

    await locate(home)
    expect(home.current).toMatchObject({ label: 'جارٍ تحديد موقعك', gps: 'locating', sheet: null })
    await act(async () => giveReading(IN_SEEB))
    await waitFor(() => expect(home.current).toMatchObject({ label: 'مسقط، السيب', gps: 'inUse' }))
    expect(home.current.area).toEqual({ governorateId: 1, governorateName: 'مسقط', wilayaId: 7 })
    expect(askedWith()).toEqual([undefined, { lat: 23.61, lng: 58.47 }])
    expect(said()).toEqual(['تم تحديث الموقع إلى: مسقط، السيب'])
    expect(await savedChoice()).toEqual({ kind: 'gps' })
  })

  it.each([
    ['a member stays on the governorate of the profile', PROFILE, 'ظفار'],
    ['a guest is still asked to set the place', null, 'حدد موقعك'],
  ])('refused: %s, and is told where to pick a wilaya', async (_who, profile, label) => {
    server.profile = profile
    phone.reply = 'refusedForGood'
    const home = await openHome()
    await locate(home)
    expect(home.current).toMatchObject({ label, sheet: null })
    expect(said()).toEqual(['يمكنك اختيار ولايتك من أعلى الصفحة'])
    expect(askedWith()).toEqual([undefined])
  })

  it('refused once: the phone lets the home ask again', async () => {
    resetPhone({ permission: 'denied', canAskAgain: true, lastKnown: IN_SEEB })
    const home = await openHome()
    expect(home.current.gps).toBe('idle')
    await locate(home)
    expect(phone.questions).toBe(1)
    await waitFor(() => expect(home.current.gps).toBe('inUse'))
  })

  it('refused for good: leads to the settings, and finds the place by itself when the reader comes back with it allowed', async () => {
    resetPhone({ permission: 'denied', canAskAgain: false, lastKnown: IN_SEEB })
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined)
    const home = await openHome()
    await act(async () => home.current.openChooser())
    expect(home.current).toMatchObject({ sheet: 'chooser', gps: 'blocked' })

    await act(async () => home.current.openSettings())
    expect(openSettings).toHaveBeenCalledTimes(1)
    phone.permission = 'granted'
    await comeBack()
    await waitFor(() => expect(home.current).toMatchObject({ sheet: null, gps: 'inUse', label: 'مسقط، السيب' }))
    expect(phone.questions).toBe(0)
  })

  it('comes back from the settings with nothing changed: the row stays as it was', async () => {
    resetPhone({ permission: 'denied', canAskAgain: false })
    jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined)
    const home = await openHome()
    await act(async () => home.current.openChooser())
    await act(async () => home.current.openSettings())
    await comeBack()
    expect(home.current).toMatchObject({ sheet: 'chooser', gps: 'blocked' })
    // Allowed on a later visit to the settings, which had nothing to do with the home's button.
    phone.permission = 'granted'
    await comeBack()
    expect(phone.readings).toEqual([])
  })

  it('location is off on the phone: says so beside the wilayas, and asks for no permission', async () => {
    phone.isLocationOn = false
    const home = await openHome()
    await locate(home)
    expect(home.current).toMatchObject({ sheet: 'chooser', gps: 'off' })
    expect(phone.questions).toBe(0)
  })

  it.each([
    ['off', 'android', 'sendIntent', ['android.settings.LOCATION_SOURCE_SETTINGS']],
    ['off', 'ios', 'openSettings', []],
    ['refused for good', 'android', 'openSettings', []],
  ] as const)('%s on %s: the button opens the page that has it', async (why, os, opens, args) => {
    resetPhone({ isLocationOn: why !== 'off', permission: 'denied', canAskAgain: false })
    jest.replaceProperty(Platform, 'OS', os)
    const opened = jest.spyOn(Linking, opens).mockResolvedValue(undefined)
    const home = await openHome()
    await act(async () => home.current.openSettings())
    expect(opened.mock.calls).toEqual([args])
  })

  it('slow: goes on after 4 seconds on the place it had, and says so', async () => {
    jest.useFakeTimers()
    await chosenBefore({ kind: 'manual', ...SALALAH })
    resetPhone({ permission: 'granted', takeReading: () => new Promise(() => {}) })
    const home = await openHome()
    await locate(home)
    await act(async () => jest.advanceTimersByTime(PHONE_POINT_TIMEOUT_MS - 1))
    expect(home.current.gps).toBe('locating')
    await act(async () => jest.advanceTimersByTime(1))
    expect(home.current).toMatchObject({ gps: 'notFound', label: 'ظفار، صلالة' })
    expect(home.current.place).toEqual({ ready: true, params: { wilayaId: 9 } })
    expect(said()).toEqual(['تعذّر تحديد موقعك'])
  })

  it('outside Oman: says so, beside the wilayas', async () => {
    resetPhone({ permission: 'granted', lastKnown: OUT_OF_OMAN })
    const home = await openHome()
    await locate(home)
    await waitFor(() => expect(home.current).toMatchObject({ sheet: 'chooser', gps: 'outside', label: 'حدد موقعك' }))
    expect(said()).toEqual(['موقعك خارج عُمان'])
  })

  it('the server can not place the phone: says it was not found, and never that it is outside Oman', async () => {
    server.profile = PROFILE
    server.canPlacePoints = false
    resetPhone({ permission: 'granted', lastKnown: IN_SEEB })
    const home = await openHome()
    await locate(home)
    await waitFor(() => expect(home.current).toMatchObject({ gps: 'notFound', label: 'ظفار', sheet: null }))
    expect(said()).toEqual(['تعذّر تحديد موقعك'])
  })

  it('a wilaya picked while the phone is still looking stays', async () => {
    let giveReading: (fix: typeof IN_SEEB) => void = () => {}
    resetPhone({ permission: 'granted', takeReading: () => new Promise((resolve) => (giveReading = resolve)) })
    const home = await openHome()
    await locate(home)
    await act(async () => home.current.pickWilaya(SALALAH))
    await act(async () => giveReading(IN_SEEB))
    expect(home.current).toMatchObject({ label: 'ظفار، صلالة', gps: 'idle' })
    expect(home.current.place.params).toEqual({ wilayaId: 9 })
  })

  it('the server fails: the button stops looking and keeps the last place', async () => {
    server.profile = PROFILE
    resetPhone({ permission: 'granted', lastKnown: IN_SEEB })
    const home = await openHome()
    await waitFor(() => expect(home.current.label).toBe('ظفار'))
    server.isDown = true
    await locate(home)
    await waitFor(() => expect(home.current.label).toBe('ظفار'))
    expect(said()).toEqual([])
  })
})

describe('a wilaya picked by hand', () => {
  it('is named at once, ranks the ads, and is saved on the phone', async () => {
    const home = await openHome()
    await act(async () => home.current.openChooser())
    await act(async () => home.current.pickWilaya(SEEB))
    expect(home.current).toMatchObject({ label: 'مسقط، السيب', sheet: null })
    expect(askedWith()).toEqual([undefined, { wilayaId: 7 }])
    expect(said()).toEqual(['تم تحديث الموقع إلى: مسقط، السيب'])
    expect(await savedChoice()).toEqual({ kind: 'manual', ...SEEB })
  })

  it('gives way to the phone when the reader wants it back', async () => {
    await chosenBefore({ kind: 'manual', ...SALALAH })
    resetPhone({ permission: 'granted', lastKnown: IN_SEEB })
    const home = await openHome()
    expect(home.current).toMatchObject({ label: 'ظفار، صلالة', gps: 'idle' })
    await locate(home)
    await waitFor(() => expect(home.current).toMatchObject({ label: 'مسقط، السيب', gps: 'inUse' }))
  })

  it('stays with no connection, and the ads come by it once there is one', async () => {
    const home = await openHome()
    server.isDown = true
    await act(async () => home.current.pickWilaya(SEEB))
    expect(home.current.label).toBe('مسقط، السيب')
    expect(home.current.place).toEqual({ ready: true, params: { wilayaId: 7 } })
  })
})

describe('a home that follows the phone', () => {
  beforeEach(async () => {
    await chosenBefore({ kind: 'gps' })
    resetPhone({ permission: 'granted', lastKnown: IN_SEEB })
  })

  it('waits for the place when it opens, asks for the ads once, and says nothing', async () => {
    let giveReading: (fix: typeof IN_SEEB) => void = () => {}
    resetPhone({ permission: 'granted', takeReading: () => new Promise((resolve) => (giveReading = resolve)) })
    const home = await openHome()
    expect(home.current.place.ready).toBe(false)
    await act(async () => giveReading(IN_SEEB))
    await waitFor(() => expect(home.current.label).toBe('مسقط، السيب'))
    expect(askedWith()).toEqual([{ lat: 23.61, lng: 58.47 }])
    expect(said()).toEqual([])
    expect(phone.questions).toBe(0)
  })

  it.each([
    ['the phone is slow', () => (phone.lastKnown = null), 'تعذّر تحديد موقعك'],
    ['location was turned off', () => (phone.isLocationOn = false), 'خدمة الموقع مغلقة'],
    ['the phone is outside Oman', () => (phone.lastKnown = OUT_OF_OMAN), 'موقعك خارج عُمان'],
    ['the server can not place the phone', () => (server.canPlacePoints = false), 'تعذّر تحديد موقعك'],
  ])('opens on the profile and says why when %s, with no sheet over the home', async (_why, happen, title) => {
    server.profile = PROFILE
    happen()
    const home = await openHome()
    await waitFor(() => expect(home.current.label).toBe('ظفار'))
    expect(said()).toEqual([title])
    expect(home.current.sheet).toBeNull()
  })

  it('opens on the profile, quietly, after the permission was taken away', async () => {
    server.profile = PROFILE
    resetPhone({ permission: 'denied', canAskAgain: false })
    const home = await openHome()
    await waitFor(() => expect(home.current).toMatchObject({ label: 'ظفار', gps: 'blocked' }))
    expect(askedWith()).toEqual([undefined])
    expect(said()).toEqual([])
  })

  it('reads the place again for a refresh, and keeps the last one when the phone does not answer', async () => {
    const home = await openHome()
    phone.lastKnown = IN_SALALAH
    let asked: unknown
    await act(async () => (asked = await home.current.refresh()))
    expect(asked).toEqual({ ready: true, params: { lat: 17.02, lng: 54.09 } })
    await waitFor(() => expect(home.current.label).toBe('ظفار، صلالة'))

    phone.lastKnown = null
    await act(async () => (asked = await home.current.refresh()))
    expect(asked).toMatchObject({ params: { lat: 17.02, lng: 54.09 } })
    expect(said()).toEqual([])
  })

  it('keeps the name on the button while the place is read again', async () => {
    const home = await openHome()
    await waitFor(() => expect(home.current.label).toBe('مسقط، السيب'))
    phone.lastKnown = null
    phone.takeReading = () => new Promise(() => {})
    await locate(home)
    expect(home.current).toMatchObject({ gps: 'locating', label: 'مسقط، السيب' })
  })

  it('takes a place up to a quarter of an hour old when it opens, and only a fresh one when the reader asks', async () => {
    const home = await openHome()
    await locate(home)
    await act(async () => home.current.refresh())
    expect(phone.readings).toEqual([15 * 60_000, 60_000, 60_000])
  })

  it('goes back to the profile when the permission is taken away meanwhile', async () => {
    server.profile = PROFILE
    const home = await openHome()
    await waitFor(() => expect(home.current.label).toBe('مسقط، السيب'))
    Object.assign(phone, { permission: 'denied', canAskAgain: false })
    await comeBack()
    await waitFor(() => expect(home.current).toMatchObject({ label: 'ظفار', gps: 'blocked' }))
    expect(home.current.place).toEqual({ ready: true, params: undefined })
  })

  it('asks for nothing new while the phone is in the same kilometre', async () => {
    const home = await openHome()
    const { place } = home.current
    phone.lastKnown = at(23.6101, 58.4701)
    await act(async () => home.current.refresh())
    expect(home.current.place).toBe(place)
  })

  it('reads the place again when the reader comes back after a quarter of an hour, not before', async () => {
    const now = jest.spyOn(Date, 'now')
    const home = await openHome()
    const opened = Date.now()
    phone.lastKnown = IN_SALALAH
    now.mockReturnValue(opened + HOME_LOCATION_MAX_AGE_MS - 1000)
    await comeBack()
    expect(home.current.label).toBe('مسقط، السيب')
    now.mockReturnValue(opened + HOME_LOCATION_MAX_AGE_MS + 1000)
    await comeBack()
    await waitFor(() => expect(home.current.label).toBe('ظفار، صلالة'))
  })
})

it('a home on a picked wilaya never reads the phone', async () => {
  await chosenBefore({ kind: 'manual', ...SEEB })
  resetPhone({ permission: 'granted', lastKnown: IN_SALALAH })
  const home = await openHome()
  await act(async () => home.current.refresh())
  await comeBack()
  expect(phone.readings).toEqual([])
})
