import React from 'react'
import { AppState } from 'react-native'
import { render, fireEvent, waitFor, cleanup } from '@testing-library/react-native'
import * as Notifications from 'expo-notifications'
import AsyncStorage from '@react-native-async-storage/async-storage'
import SettingsScreen from '../settings'
import { toastService } from '../../../src/store/toastStore'
import { personalizationApi } from '../../../src/features/home/api/personalization'
import { queryClient } from '../../../src/api/queryClient'
import { useSearchHistoryStore } from '../../../src/store/searchHistoryStore'
import {
  __feedEventsForTests,
  setFeedEventsOwner,
  trackFeedEvent,
} from '../../../src/features/home/events/feedEventsQueue'

let mockAuthState: any = { user: null, isGuest: true, logout: jest.fn() }

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() } }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('@expo/vector-icons', () => {
  const R = require('react')
  const { Text } = require('react-native')
  return { Ionicons: (props: any) => R.createElement(Text, props, props.name) }
})
jest.mock('expo-notifications', () => ({ getPermissionsAsync: jest.fn() }))
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }))
jest.mock('../../../src/store/authStore', () => ({
  useAuthStore: (sel?: (s: any) => any) => (sel ? sel(mockAuthState) : mockAuthState),
}))
jest.mock('../../../src/store/toastStore', () => ({ toastService: { show: jest.fn(), confirm: jest.fn() } }))
jest.mock('../../../src/components/ui/GlassNavBar', () => ({ GlassNavBar: () => null }))
jest.mock('../../../src/components/ui/SupportHelpButton', () => ({ SupportHelpButton: () => null }))
jest.mock('../../../src/components/profile/DeletionScheduledBanner', () => ({ DeletionScheduledBanner: () => null }))
jest.mock('../../../src/features/home/api/personalization', () => ({
  personalizationApi: { get: jest.fn(), set: jest.fn(), clearData: jest.fn() },
}))

const api = personalizationApi as unknown as { get: jest.Mock; set: jest.Mock; clearData: jest.Mock }
const show = toastService.show as jest.Mock
const confirm = toastService.confirm as jest.Mock

/** What this phone still keeps of what the user did: a recent search and an event not sent yet. */
function leaveTraces() {
  useSearchHistoryStore.setState({ terms: ['كامري'], hydrated: true })
  __feedEventsForTests().reset()
  setFeedEventsOwner('guest')
  trackFeedEvent({ type: 'open_detail', entityType: 'CAR', entityId: 'car-1', source: 'home' })
}
const tracesLeft = () => ({
  searches: useSearchHistoryStore.getState().terms.length,
  events: __feedEventsForTests().queue.length,
})

beforeEach(() => {
  jest.clearAllMocks()
  queryClient.clear()
  mockAuthState = { user: null, isGuest: true, logout: jest.fn() }
  ;(Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' })
  ;(AsyncStorage.getItem as jest.Mock).mockResolvedValue(null)
  jest.spyOn(AppState, 'addEventListener').mockImplementation(() => ({ remove: jest.fn() }) as any)
  api.get.mockResolvedValue({ enabled: true, updatedAt: null })
  leaveTraces()
})

afterEach(async () => {
  await cleanup()
  queryClient.clear()
  jest.restoreAllMocks()
})

describe('settings privacy section', () => {
  it('shows for a guest too, switch on by default', async () => {
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    expect(ui.getByTestId('settings-privacy-section')).toBeTruthy()
    expect(ui.getByText('إعلانات حسب اهتماماتك')).toBeTruthy()
    expect(ui.getByText('نرتّب الإعلانات حسب ما تتصفحه وتبحث عنه')).toBeTruthy()
    expect(ui.getByTestId('settings-personalization-switch').props.value).toBe(true)
  })

  it('turning it off saves, deletes what this phone keeps, and says what the order is now', async () => {
    api.set.mockResolvedValue({ enabled: false, updatedAt: null })
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    await fireEvent(ui.getByTestId('settings-personalization-switch'), 'valueChange', false)
    await waitFor(() => expect(api.set).toHaveBeenCalledWith(false))
    await waitFor(() => expect(show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'success', title: 'تم إيقاف التخصيص' })))
    expect(tracesLeft()).toEqual({ searches: 0, events: 0 })
    // The saved state re-renders on React Query's next notify tick, after the toast; wait for it.
    expect(await ui.findByText('متوقف. ترتيب عام لا يعتمد على اهتماماتك')).toBeTruthy()
  })

  it('turning it on keeps the recent searches, and drops the events from when it was off', async () => {
    api.get.mockResolvedValue({ enabled: false, updatedAt: null })
    api.set.mockResolvedValue({ enabled: true, updatedAt: null })
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(ui.getByTestId('settings-personalization-switch').props.value).toBe(false))
    await fireEvent(ui.getByTestId('settings-personalization-switch'), 'valueChange', true)
    await waitFor(() => expect(tracesLeft()).toEqual({ searches: 1, events: 0 }))
  })

  it('puts the switch back and shows an error when saving fails', async () => {
    api.set.mockRejectedValue(new Error('boom'))
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    await fireEvent(ui.getByTestId('settings-personalization-switch'), 'valueChange', false)
    await waitFor(() => expect(show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })))
    expect(tracesLeft()).toEqual({ searches: 1, events: 1 })
    // The rollback re-renders on React Query's next notify tick, after the toast; wait for it.
    await waitFor(() => expect(ui.getByTestId('settings-personalization-switch').props.value).toBe(true))
  })

  it('shows what the server saved when only the phone failed', async () => {
    api.set.mockImplementation(async (enabled: boolean) => {
      api.get.mockResolvedValue({ enabled, updatedAt: null })
      return { enabled, updatedAt: null }
    })
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('disk'))
    await fireEvent(ui.getByTestId('settings-personalization-switch'), 'valueChange', false)
    await waitFor(() => expect(show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })))
    await waitFor(() => expect(ui.getByTestId('settings-personalization-switch').props.value).toBe(false))
  })

  it('clear my data asks first (danger), then clears and confirms', async () => {
    api.clearData.mockResolvedValue(undefined)
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    await fireEvent.press(ui.getByTestId('settings-clear-my-data'))
    expect(api.clearData).not.toHaveBeenCalled()
    const cfg = confirm.mock.calls[0][0]
    expect(cfg).toMatchObject({ title: 'مسح بياناتك؟', intent: 'danger', confirmLabel: 'مسح', cancelLabel: 'إلغاء' })
    await cfg.onConfirm()
    await waitFor(() => expect(api.clearData).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'success', title: 'تم مسح بياناتك' })))
    expect(tracesLeft()).toEqual({ searches: 0, events: 0 })
  })

  it('does not say the data is gone when the server or the phone could not delete it', async () => {
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    await fireEvent.press(ui.getByTestId('settings-clear-my-data'))
    const { onConfirm } = confirm.mock.calls[0][0]

    api.clearData.mockRejectedValueOnce(new Error('boom'))
    await onConfirm()
    expect(tracesLeft()).toEqual({ searches: 1, events: 1 })

    api.clearData.mockResolvedValue(undefined)
    jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('disk'))
    await onConfirm()

    expect(show.mock.calls.map(([toast]) => toast.kind)).toEqual(['error', 'error'])
  })
})
