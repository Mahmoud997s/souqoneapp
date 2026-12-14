import NetInfo from '@react-native-community/netinfo'
import { onlineManager } from '@tanstack/react-query'
import { installOnlineManager, isReachable } from '../onlineManagerSetup'
import { queryClient } from '../queryClient'

describe('isReachable', () => {
  it('is online while the first check has not finished (null)', () => {
    expect(isReachable({ isConnected: null, isInternetReachable: null })).toBe(true)
    expect(isReachable({ isConnected: true, isInternetReachable: null })).toBe(true)
  })

  it('is offline when there is no connection or no internet', () => {
    expect(isReachable({ isConnected: false, isInternetReachable: null })).toBe(false)
    expect(isReachable({ isConnected: true, isInternetReachable: false })).toBe(false)
  })

  it('is online when both say yes', () => {
    expect(isReachable({ isConnected: true, isInternetReachable: true })).toBe(true)
  })
})

describe('installOnlineManager', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('feeds NetInfo changes into onlineManager, once', () => {
    const listeners: Array<(s: any) => void> = []
    ;(NetInfo.addEventListener as jest.Mock).mockImplementation((cb: (s: any) => void) => {
      listeners.push(cb)
      return jest.fn()
    })

    installOnlineManager()
    installOnlineManager()

    expect(NetInfo.addEventListener).toHaveBeenCalledTimes(1)
    listeners[0]({ isConnected: false, isInternetReachable: false })
    expect(onlineManager.isOnline()).toBe(false)
    listeners[0]({ isConnected: true, isInternetReachable: true })
    expect(onlineManager.isOnline()).toBe(true)
  })
})

describe('queryClient network mode', () => {
  it('keeps sending requests while offline so screens reach their error state', () => {
    const defaults = queryClient.getDefaultOptions()
    expect(defaults.queries?.networkMode).toBe('always')
    expect(defaults.mutations?.networkMode).toBe('always')
  })
})
