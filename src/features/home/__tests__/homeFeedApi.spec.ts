import AsyncStorage from '@react-native-async-storage/async-storage'
import { apiClient } from '../../../api/client'
import {
  homeFeedApi,
  homeFeedErrorKind,
  isFeedSessionLost,
  isHomeFeedDisabled,
} from '../api/homeFeed'
import { __resetDeviceIdForTests, getDeviceId } from '../api/deviceId'
import { httpError, page } from './fixtures'

jest.mock('../../../api/client', () => ({ apiClient: { get: jest.fn() } }))
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => '3F2504E0-4F89-41D3-9A0C-0305E82C3301') }))

const get = apiClient.get as jest.Mock

describe('homeFeedApi', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    __resetDeviceIdForTests()
    await AsyncStorage.clear()
  })

  it('reads a page with section, limit, cursor and place, without the global error toast', async () => {
    get.mockResolvedValue({ data: page([]) })
    await homeFeedApi.getFeed({ section: 'cars', cursor: 'abc', location: { wilayaId: 7 } })
    const [url, config] = get.mock.calls[0]
    expect(url).toBe('/home/feed')
    expect(config.params).toEqual({ section: 'cars', limit: 20, cursor: 'abc', wilayaId: 7 })
    expect(config.skipErrorDialog).toBe(true)
    expect(config.headers['X-Device-Id']).toBe('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('sends no cursor on the first page, and lat/lng when given', async () => {
    get.mockResolvedValue({ data: page([]) })
    await homeFeedApi.getFeed({ section: 'all', location: { lat: 23.6, lng: 58.4 } })
    expect(get.mock.calls[0][1].params).toEqual({ section: 'all', limit: 20, lat: 23.6, lng: 58.4 })
  })

  it('reads the flag as off unless the server says exactly true', async () => {
    get.mockResolvedValueOnce({ data: { enabled: true } }).mockResolvedValueOnce({ data: { enabled: 'yes' } })
    expect(await homeFeedApi.getConfig()).toEqual({ enabled: true })
    expect(await homeFeedApi.getConfig()).toEqual({ enabled: false })
    expect(get.mock.calls[0][0]).toBe('/home/feed/config')
  })

  it('makes and sends no device id for the flag check, which old-home users make too', async () => {
    get.mockResolvedValue({ data: { enabled: false } })
    await homeFeedApi.getConfig()
    expect(get.mock.calls[0][1].headers).toBeUndefined()
    expect(await AsyncStorage.getItem('souqone.home.deviceId')).toBeNull()
  })

  it('asks the new-count with section and since', async () => {
    get.mockResolvedValue({ data: { count: 3, capped: false, checkedAt: 'x' } })
    expect((await homeFeedApi.getNewCount('parts', '2026-12-13T10:00:00.000Z')).count).toBe(3)
    expect(get.mock.calls[0][1].params).toEqual({ section: 'parts', since: '2026-12-13T10:00:00.000Z' })
  })
})

describe('device id', () => {
  beforeEach(async () => {
    __resetDeviceIdForTests()
    await AsyncStorage.clear()
  })

  it('makes one UUID v4, keeps it, and reuses it', async () => {
    const first = await getDeviceId()
    __resetDeviceIdForTests()
    const second = await getDeviceId()
    expect(first).toBe('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
    expect(second).toBe(first)
  })

  it('replaces a stored value that is not a UUID v4', async () => {
    await AsyncStorage.setItem('souqone.home.deviceId', 'not-a-uuid')
    expect(await getDeviceId()).toBe('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
  })

  it('gives null when storage fails, so the request goes without it', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'))
    expect(await getDeviceId()).toBeNull()
  })
})

describe('error kinds', () => {
  it('knows the contract codes', () => {
    expect(isHomeFeedDisabled(httpError(404, 'HOME_FEED_DISABLED'))).toBe(true)
    expect(isHomeFeedDisabled(httpError(404))).toBe(false)
    expect(isFeedSessionLost(httpError(410, 'FEED_SESSION_EXPIRED'))).toBe(true)
    expect(isFeedSessionLost(httpError(400, 'INVALID_CURSOR'))).toBe(true)
    expect(isFeedSessionLost(httpError(400, 'VALIDATION_FAILED'))).toBe(false)
  })

  it('sorts errors for the state texts', () => {
    expect(homeFeedErrorKind(httpError(404, 'HOME_FEED_DISABLED'))).toBe('disabled')
    expect(homeFeedErrorKind(httpError(429))).toBe('rate_limited')
    expect(homeFeedErrorKind(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }))).toBe('network')
    expect(homeFeedErrorKind(httpError(503))).toBe('server')
  })
})
