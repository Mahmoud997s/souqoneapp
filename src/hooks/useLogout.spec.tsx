import { act, renderHook } from '@testing-library/react-native'
import { router } from 'expo-router'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'
import { loginRoute } from '../navigation/listingRoutes'
import { useLogout } from './useLogout'

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }))
jest.mock('../store/toastStore', () => ({ toastService: { show: jest.fn(), confirm: jest.fn() } }))

const confirmMock = toastService.confirm as jest.Mock

describe('useLogout', () => {
  const logout = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ logout })
  })

  async function pressLogout() {
    const { result } = await renderHook(() => useLogout())
    await act(async () => result.current())
    return confirmMock.mock.calls[0][0] as { onConfirm: () => Promise<void> }
  }

  it('keeps the person signed in until they confirm', async () => {
    await pressLogout()

    expect(logout).not.toHaveBeenCalled()
    expect(router.replace).not.toHaveBeenCalled()
  })

  it('signs out and opens the sign-in page once confirmed', async () => {
    const dialog = await pressLogout()

    await act(async () => {
      await dialog.onConfirm()
    })

    expect(logout).toHaveBeenCalledTimes(1)
    expect(router.replace).toHaveBeenCalledWith(loginRoute())
  })
})
