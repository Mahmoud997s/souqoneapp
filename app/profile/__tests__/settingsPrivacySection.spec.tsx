import React from 'react'
import { AppState } from 'react-native'
import { render, fireEvent, waitFor, cleanup } from '@testing-library/react-native'
import * as Notifications from 'expo-notifications'
import AsyncStorage from '@react-native-async-storage/async-storage'
import SettingsScreen from '../settings'
import { toastService } from '../../../src/store/toastStore'
import { personalizationApi } from '../../../src/features/home/api/personalization'
import { queryClient } from '../../../src/api/queryClient'

let mockHomeOn = false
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
jest.mock('../../../src/features/home/hooks/useHomeFeedConfig', () => ({
  useHomeFeedConfig: () => ({ enabled: mockHomeOn, isSettled: true, showNewHome: mockHomeOn }),
}))
jest.mock('../../../src/features/home/api/personalization', () => ({
  personalizationApi: { get: jest.fn(), set: jest.fn(), clearData: jest.fn() },
}))

const api = personalizationApi as unknown as { get: jest.Mock; set: jest.Mock; clearData: jest.Mock }
const show = toastService.show as jest.Mock
const confirm = toastService.confirm as jest.Mock

beforeEach(() => {
  jest.clearAllMocks()
  queryClient.clear()
  mockHomeOn = false
  mockAuthState = { user: null, isGuest: true, logout: jest.fn() }
  ;(Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' })
  ;(AsyncStorage.getItem as jest.Mock).mockResolvedValue(null)
  jest.spyOn(AppState, 'addEventListener').mockImplementation(() => ({ remove: jest.fn() }) as any)
  api.get.mockResolvedValue({ enabled: true, updatedAt: null })
})

afterEach(async () => {
  await cleanup()
  queryClient.clear()
  jest.restoreAllMocks()
})

describe('settings privacy section (smart home)', () => {
  it('is hidden and calls nothing while the home flag is off', async () => {
    const ui = await render(<SettingsScreen />)
    expect(ui.queryByTestId('settings-privacy-section')).toBeNull()
    expect(api.get).not.toHaveBeenCalled()
  })

  it('shows for a guest too while the flag is on, switch on by default', async () => {
    mockHomeOn = true
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    expect(ui.getByTestId('settings-privacy-section')).toBeTruthy()
    expect(ui.getByText('إعلانات حسب اهتماماتك')).toBeTruthy()
    expect(ui.getByText('نرتّب الإعلانات حسب ما تتصفحه وتبحث عنه')).toBeTruthy()
    expect(ui.getByTestId('settings-personalization-switch').props.value).toBe(true)
  })

  it('turning it off saves, says the interests were cleared, and shows the newest-first text', async () => {
    mockHomeOn = true
    api.set.mockResolvedValue({ enabled: false, updatedAt: null })
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    await fireEvent(ui.getByTestId('settings-personalization-switch'), 'valueChange', false)
    await waitFor(() => expect(api.set).toHaveBeenCalledWith(false))
    await waitFor(() => expect(show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'success', title: 'تم إيقاف التخصيص' })))
    // The saved state re-renders on React Query's next notify tick, after the toast; wait for it.
    expect(await ui.findByText('متوقف. تظهر لك الإعلانات الأحدث أولاً')).toBeTruthy()
  })

  it('puts the switch back and shows an error when saving fails', async () => {
    mockHomeOn = true
    api.set.mockRejectedValue(new Error('boom'))
    const ui = await render(<SettingsScreen />)
    await waitFor(() => expect(api.get).toHaveBeenCalled())
    await fireEvent(ui.getByTestId('settings-personalization-switch'), 'valueChange', false)
    await waitFor(() => expect(show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })))
    // The rollback re-renders on React Query's next notify tick, after the toast; wait for it.
    await waitFor(() => expect(ui.getByTestId('settings-personalization-switch').props.value).toBe(true))
  })

  it('clear my data asks first (danger), then clears and confirms', async () => {
    mockHomeOn = true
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
  })
})
