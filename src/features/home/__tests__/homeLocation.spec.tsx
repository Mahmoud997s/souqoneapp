import React from 'react'
import { Linking } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, fireEvent, render, renderHook } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toastService } from '../../../store/toastStore'
import type { HomeFeedLocation } from '../api/homeFeedTypes'
import { HOME_LOCATION_STORAGE_KEY, parseSaved, useHomeLocationStore } from '../location/homeLocationStore'
import { HOME_LOCATION_EMPTY_LABEL, homeLocationLabel, joinPlace } from '../location/homeLocationLabel'
import { HOME_LOCATION_INTRO_DELAY_MS, homeLocationParams, readHomePoint, useHomeLocation } from '../location/useHomeLocation'
import { HomeLocationSheet } from '../location/HomeLocationSheet'
import { HOME_LOCATION_TEXTS } from '../location/homeLocationTexts'

const mockLocation = {
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}
jest.mock('expo-location', () => ({
  Accuracy: { Low: 2 },
  getForegroundPermissionsAsync: (...a: unknown[]) => mockLocation.getForegroundPermissionsAsync(...a),
  requestForegroundPermissionsAsync: (...a: unknown[]) => mockLocation.requestForegroundPermissionsAsync(...a),
  getLastKnownPositionAsync: (...a: unknown[]) => mockLocation.getLastKnownPositionAsync(...a),
  getCurrentPositionAsync: (...a: unknown[]) => mockLocation.getCurrentPositionAsync(...a),
}))

jest.mock('../../../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn(async () => [
      { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
      { id: 2, nameAr: 'ظفار', nameEn: 'Dhofar' },
    ]),
    getWilayas: jest.fn(async (id: number) =>
      id === 1 ? [{ id: 7, nameAr: 'السيب', nameEn: 'Seeb' }, { id: 8, nameAr: 'مسقط', nameEn: 'Muscat' }] : [],
    ),
  },
}))

jest.mock('../../../components/ui/ModalToastHost', () => ({ ModalToastHost: () => null }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))
jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native')
  return { Ionicons: (p: any) => <View testID={`icon-${p.name}`} /> }
})

const showToast = jest.spyOn(toastService, 'show').mockImplementation(() => undefined as any)
const fix = (lat: number, lng: number) => ({ coords: { latitude: lat, longitude: lng } })
const SEEB = { wilayaId: 7, wilayaName: 'السيب', governorateId: 1, governorateName: 'مسقط' }

beforeEach(async () => {
  for (const fn of Object.values(mockLocation)) fn.mockReset()
  mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true })
  mockLocation.getLastKnownPositionAsync.mockResolvedValue(null)
  showToast.mockClear()
  await AsyncStorage.clear()
  useHomeLocationStore.setState({ choice: { kind: 'none' }, introSeen: false, hydrated: false })
})

describe('home place: the saved choice', () => {
  it('reads what was saved and drops anything it cannot read', () => {
    expect(parseSaved(null)).toEqual({ choice: { kind: 'none' }, introSeen: false })
    expect(parseSaved('not json')).toEqual({ choice: { kind: 'none' }, introSeen: false })
    expect(parseSaved(JSON.stringify({ choice: { kind: 'manual', ...SEEB }, introSeen: true }))).toEqual({
      choice: { kind: 'manual', ...SEEB },
      introSeen: true,
    })
    // a wilaya without its names, or ids that are not whole numbers, is not a place
    expect(parseSaved(JSON.stringify({ choice: { kind: 'manual', wilayaId: 7 } })).choice).toEqual({ kind: 'none' })
    expect(parseSaved(JSON.stringify({ choice: { ...SEEB, kind: 'manual', wilayaId: '7' } })).choice).toEqual({ kind: 'none' })
    expect(parseSaved(JSON.stringify({ choice: { kind: 'gps' }, introSeen: 'yes' }))).toEqual({ choice: { kind: 'gps' }, introSeen: false })
  })

  it('saves a choice without any point, and a choice made during the first read wins', async () => {
    let finishRead: (v: string | null) => void = () => {}
    jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(() => new Promise((r) => (finishRead = r)))
    const reading = useHomeLocationStore.getState().hydrate()
    useHomeLocationStore.getState().setChoice({ kind: 'gps' })
    finishRead(JSON.stringify({ choice: { kind: 'manual', ...SEEB }, introSeen: true }))
    await reading
    expect(useHomeLocationStore.getState().choice).toEqual({ kind: 'gps' })
    const saved = await AsyncStorage.getItem(HOME_LOCATION_STORAGE_KEY)
    expect(JSON.parse(saved!)).toEqual({ choice: { kind: 'gps' }, introSeen: true })
    expect(saved).not.toMatch(/lat|lng/)
  })
})

describe('home place: the pill text', () => {
  it('joins wilaya and governorate like the prototype, once when they share a name', () => {
    expect(joinPlace('السيب', 'مسقط')).toBe('السيب، مسقط')
    expect(joinPlace('مسقط', 'مسقط')).toBe('مسقط')
    expect(joinPlace(null, 'ظفار')).toBe('ظفار')
    expect(joinPlace(' ', null)).toBeNull()
  })

  it('a picked wilaya first, then the server answer, then the empty pill', () => {
    const server: HomeFeedLocation = { source: 'gps', governorateId: 2, governorateName: 'ظفار', wilayaId: 9, wilayaName: 'صلالة' }
    expect(homeLocationLabel({ kind: 'manual', ...SEEB }, server)).toEqual({ text: 'السيب، مسقط', empty: false })
    expect(homeLocationLabel({ kind: 'gps' }, server)).toEqual({ text: 'صلالة، ظفار', empty: false })
    expect(homeLocationLabel({ kind: 'none' }, { ...server, source: 'none' })).toEqual({ text: HOME_LOCATION_EMPTY_LABEL, empty: true })
    expect(homeLocationLabel({ kind: 'none' }, null)).toEqual({ text: HOME_LOCATION_EMPTY_LABEL, empty: true })
  })
})

describe('home place: what the feed is asked with', () => {
  it('sends a wilaya, or a point only with the permission and a reading, else nothing', () => {
    expect(homeLocationParams({ kind: 'manual', ...SEEB }, 'denied', null)).toEqual({ wilayaId: 7 })
    expect(homeLocationParams({ kind: 'gps' }, 'granted', { lat: 23.6, lng: 58.4 })).toEqual({ lat: 23.6, lng: 58.4 })
    expect(homeLocationParams({ kind: 'gps' }, 'denied', { lat: 23.6, lng: 58.4 })).toBeUndefined()
    expect(homeLocationParams({ kind: 'gps' }, 'granted', null)).toBeUndefined()
    expect(homeLocationParams({ kind: 'none' }, 'granted', { lat: 1, lng: 2 })).toBeUndefined()
  })

  it('uses a fresh last known place, else one quick reading, and gives up after the time limit', async () => {
    mockLocation.getLastKnownPositionAsync.mockResolvedValueOnce(fix(23.6, 58.4))
    await expect(readHomePoint()).resolves.toEqual({ lat: 23.6, lng: 58.4 })
    expect(mockLocation.getCurrentPositionAsync).not.toHaveBeenCalled()

    mockLocation.getCurrentPositionAsync.mockResolvedValueOnce(fix(17, 54))
    await expect(readHomePoint()).resolves.toEqual({ lat: 17, lng: 54 })

    mockLocation.getCurrentPositionAsync.mockReturnValueOnce(new Promise(() => {}))
    await expect(readHomePoint(10)).resolves.toBeNull()

    mockLocation.getLastKnownPositionAsync.mockRejectedValueOnce(new Error('off'))
    await expect(readHomePoint()).resolves.toBeNull()
  })
})

function renderPlace(enabled = true, serverLocation: HomeFeedLocation | null = null) {
  return renderHook((p: { enabled: boolean; serverLocation: HomeFeedLocation | null }) => useHomeLocation(p), {
    initialProps: { enabled, serverLocation },
  })
}
const flush = () => act(async () => {})

describe('home place: the hook', () => {
  it('does nothing at all while the flag is off', async () => {
    const { result } = await renderPlace(false)
    await flush()
    expect(mockLocation.getForegroundPermissionsAsync).not.toHaveBeenCalled()
    expect(useHomeLocationStore.getState().hydrated).toBe(false)
    expect(result.current.ready).toBe(false)
    expect(result.current.sheet).toBeNull()
    expect(result.current.params).toBeUndefined()
  })

  it('opens the explainer 1.2 s after the first open, only before any answer', async () => {
    jest.useFakeTimers()
    try {
      const { result } = await renderPlace()
      await flush()
      expect(result.current.ready).toBe(true)
      await act(async () => jest.advanceTimersByTime(HOME_LOCATION_INTRO_DELAY_MS - 1))
      expect(result.current.sheet).toBeNull()
      await act(async () => jest.advanceTimersByTime(1))
      expect(result.current.sheet).toBe('intro')
      await act(async () => result.current.closeSheet())
      expect(result.current.sheet).toBeNull()
      expect(useHomeLocationStore.getState().introSeen).toBe(true)
    } finally {
      jest.useRealTimers()
    }
  })

  it('never opens the explainer again once answered, or when the permission was already decided', async () => {
    jest.useFakeTimers()
    try {
      useHomeLocationStore.setState({ introSeen: true, hydrated: true })
      const seen = await renderPlace()
      await act(async () => jest.advanceTimersByTime(5000))
      expect(seen.result.current.sheet).toBeNull()

      useHomeLocationStore.setState({ introSeen: false })
      mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false })
      const denied = await renderPlace()
      await act(async () => jest.advanceTimersByTime(5000))
      expect(denied.result.current.sheet).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })

  it('"use my location" asks Apple, reads the place once, ranks by it and saves gps', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true })
    mockLocation.getLastKnownPositionAsync.mockResolvedValue(fix(23.61, 58.47))
    const { result, rerender } = await renderPlace()
    await flush()
    await act(async () => result.current.locateMe())
    await flush()
    expect(mockLocation.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1)
    expect(result.current.params).toEqual({ lat: 23.61, lng: 58.47 })
    expect(result.current.usingGps).toBe(true)
    expect(result.current.ready).toBe(true)
    expect(useHomeLocationStore.getState().choice).toEqual({ kind: 'gps' })
    expect(mockLocation.getLastKnownPositionAsync).toHaveBeenCalledTimes(1)

    // the server names the nearest wilaya: said once
    const answer: HomeFeedLocation = { source: 'gps', governorateId: 1, governorateName: 'مسقط', wilayaId: 7, wilayaName: 'السيب' }
    await rerender({ enabled: true, serverLocation: answer })
    await rerender({ enabled: true, serverLocation: { ...answer } })
    expect(showToast).toHaveBeenCalledTimes(1)
    expect(showToast).toHaveBeenCalledWith({ kind: 'success', title: HOME_LOCATION_TEXTS.rankedNear('السيب') })
    expect(result.current.label).toEqual({ text: 'السيب، مسقط', empty: false })
  })

  it('a refused prompt keeps the home on the profile and says where to pick a wilaya', async () => {
    mockLocation.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false })
    const { result } = await renderPlace()
    await flush()
    await act(async () => result.current.locateMe())
    await flush()
    expect(result.current.params).toBeUndefined()
    expect(result.current.permission).toBe('denied')
    expect(useHomeLocationStore.getState().choice).toEqual({ kind: 'none' })
    expect(useHomeLocationStore.getState().introSeen).toBe(true)
    expect(showToast).toHaveBeenCalledWith({ kind: 'info', title: HOME_LOCATION_TEXTS.deniedHint })
    expect(mockLocation.getLastKnownPositionAsync).not.toHaveBeenCalled()
  })

  it('with the permission turned off for good, "use my location" opens the phone settings instead', async () => {
    mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false })
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined)
    const { result } = await renderPlace()
    await flush()
    await act(async () => result.current.locateMe())
    expect(openSettings).toHaveBeenCalledTimes(1)
    expect(mockLocation.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
  })

  it('a saved gps choice holds the feed until the reading is back, with no prompt', async () => {
    useHomeLocationStore.setState({ choice: { kind: 'gps' }, introSeen: true, hydrated: true })
    mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true })
    let giveFix: (v: unknown) => void = () => {}
    mockLocation.getLastKnownPositionAsync.mockReturnValue(new Promise((r) => (giveFix = r)))
    const { result } = await renderPlace()
    await flush()
    expect(result.current.ready).toBe(false)
    await act(async () => giveFix(fix(17.02, 54.09)))
    expect(result.current.ready).toBe(true)
    expect(result.current.params).toEqual({ lat: 17.02, lng: 54.09 })
    expect(mockLocation.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
  })

  it('a saved gps choice whose permission was taken away asks with nothing (the server uses the profile)', async () => {
    useHomeLocationStore.setState({ choice: { kind: 'gps' }, introSeen: true, hydrated: true })
    mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: true })
    const { result } = await renderPlace()
    await flush()
    expect(result.current.ready).toBe(true)
    expect(result.current.params).toBeUndefined()
    expect(mockLocation.getLastKnownPositionAsync).not.toHaveBeenCalled()
  })

  it('a picked wilaya ranks at once, keeps its name, and says so', async () => {
    const { result } = await renderPlace()
    await flush()
    await act(async () => result.current.pickWilaya(SEEB))
    expect(result.current.params).toEqual({ wilayaId: 7 })
    expect(result.current.label).toEqual({ text: 'السيب، مسقط', empty: false })
    expect(result.current.sheet).toBeNull()
    expect(showToast).toHaveBeenCalledWith({ kind: 'success', title: HOME_LOCATION_TEXTS.rankedNear('السيب') })
  })

  it('keeps the same params object while nothing about the place changed (no refetch)', async () => {
    useHomeLocationStore.setState({ choice: { kind: 'manual', ...SEEB }, introSeen: true, hydrated: true })
    const { result, rerender } = await renderPlace()
    await flush()
    const first = result.current.params
    await rerender({ enabled: true, serverLocation: null })
    expect(result.current.params).toBe(first)
  })
})

describe('home place: the sheet', () => {
  const props = {
    permission: 'undetermined' as const,
    usingGps: false,
    selectedWilayaId: null,
    onClose: jest.fn(),
    onShowChooser: jest.fn(),
    onLocateMe: jest.fn(),
    onPickWilaya: jest.fn(),
  }
  const renderSheet = (extra: Partial<React.ComponentProps<typeof HomeLocationSheet>>) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
    return render(
      <QueryClientProvider client={client}>
        <HomeLocationSheet mode={null} {...props} {...extra} />
      </QueryClientProvider>,
    )
  }
  beforeEach(() => Object.values(props).forEach((v) => typeof v === 'function' && (v as jest.Mock).mockClear()))

  it('the explainer has the prototype words and its three answers', async () => {
    const ui = await renderSheet({ mode: 'intro' })
    expect(ui.getByText(HOME_LOCATION_TEXTS.introTitle)).toBeTruthy()
    await fireEvent.press(ui.getByTestId('home-location-use'))
    await fireEvent.press(ui.getByTestId('home-location-pick'))
    await fireEvent.press(ui.getByTestId('home-location-later'))
    expect(props.onLocateMe).toHaveBeenCalledTimes(1)
    expect(props.onShowChooser).toHaveBeenCalledTimes(1)
    expect(props.onClose).toHaveBeenCalledTimes(1)
  })

  it('the chooser lists the app governorates, opens one and picks a wilaya with both names', async () => {
    const ui = await renderSheet({ mode: 'chooser' })
    await fireEvent.press(await ui.findByTestId('home-location-gov-1'))
    expect(ui.getByText('ظفار')).toBeTruthy()
    await fireEvent.press(await ui.findByTestId('home-location-wilaya-7'))
    expect(props.onPickWilaya).toHaveBeenCalledWith({ wilayaId: 7, wilayaName: 'السيب', governorateId: 1, governorateName: 'مسقط' })
  })

  it('says when the permission is closed, and when the location is in use', async () => {
    const denied = await renderSheet({ mode: 'chooser', permission: 'denied' })
    expect(denied.getByTestId('home-location-perm-note').props.children).toBe(HOME_LOCATION_TEXTS.permissionOff)
    const inUse = await renderSheet({ mode: 'chooser', permission: 'granted', usingGps: true })
    expect(inUse.getByTestId('home-location-perm-note').props.children).toBe(HOME_LOCATION_TEXTS.inUse)
  })

  it('draws nothing while closed', async () => {
    const ui = await renderSheet({ mode: null })
    expect(ui.queryByTestId('home-location-intro')).toBeNull()
    expect(ui.queryByTestId('home-location-chooser')).toBeNull()
  })
})
