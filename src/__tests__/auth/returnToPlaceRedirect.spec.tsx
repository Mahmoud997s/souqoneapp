import React from 'react'
import { renderHook } from '@testing-library/react-native'
import { useAuthGuard } from '../../hooks/useAuthGuard'
import { useAuthStore } from '../../store/authStore'

const mockPush = jest.fn()
const mockReplace = jest.fn()
let mockCurrentPathname = '/'

jest.mock('expo-router', () =>
  require('../helpers/mockExpoRouter').createExpoRouterMock({
    router: {
      push: (...args: any[]) => mockPush(...args),
      replace: (...args: any[]) => mockReplace(...args),
      back: jest.fn(),
    },
    useRouter: () => ({
      push: (...args: any[]) => mockPush(...args),
      replace: (...args: any[]) => mockReplace(...args),
      back: jest.fn(),
    }),
    usePathname: () => mockCurrentPathname,
    useSegments: () => ['(tabs)'],
  })
)

describe('G2 / K8: Return-to-place redirect propagation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCurrentPathname = '/'
    useAuthStore.setState({ user: null, isLoggedIn: false, isGuest: false })
  })

  describe('useAuthGuard', () => {
    it('redirects to login with encoded redirect parameter when on protected screen', async () => {
      mockCurrentPathname = '/cars/new'

      await renderHook(() => useAuthGuard())

      expect(mockPush).toHaveBeenCalledWith(
        '/(auth)/login?redirect=%2Fcars%2Fnew'
      )
    })

    it('redirects to login without redirect parameter when on root or auth route', async () => {
      mockCurrentPathname = '/'

      await renderHook(() => useAuthGuard())

      expect(mockPush).toHaveBeenCalledWith('/(auth)/login')
    })
  })
})
