import AsyncStorage from '@react-native-async-storage/async-storage'
import { apiClient } from '../../../api/client'
import { personalizationApi } from '../api/personalization'
import { roundCoordinate } from '../../../services/location/roundCoordinate'
import { homeFeedApi } from '../api/homeFeed'
import { homeLocationKey } from '../hooks/homeFeedKeys'
import { __resetDeviceIdForTests } from '../../../services/deviceId'
import { page } from './fixtures'

jest.mock('../../../api/client', () => ({ apiClient: { get: jest.fn(), put: jest.fn(), delete: jest.fn() } }))
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => '3F2504E0-4F89-41D3-9A0C-0305E82C3301') }))

const client = apiClient as unknown as { get: jest.Mock; put: jest.Mock; delete: jest.Mock }
const DEVICE = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

beforeEach(async () => {
  jest.clearAllMocks()
  __resetDeviceIdForTests()
  await AsyncStorage.clear()
})

describe('personalizationApi', () => {
  it('reads the switch with the device id and no global error toast; on unless the server says false', async () => {
    client.get.mockResolvedValueOnce({ data: { enabled: false, updatedAt: '2026-12-13T10:00:00.000Z' } })
    expect(await personalizationApi.get()).toEqual({ enabled: false, updatedAt: '2026-12-13T10:00:00.000Z' })
    const [url, config] = client.get.mock.calls[0]
    expect(url).toBe('/personalization')
    expect(config.headers['X-Device-Id']).toBe(DEVICE)
    expect(config.skipErrorDialog).toBe(true)

    client.get.mockResolvedValueOnce({ data: {} })
    expect((await personalizationApi.get()).enabled).toBe(true)
  })

  it('sets the switch with PUT { enabled }', async () => {
    client.put.mockResolvedValue({ data: { enabled: false, updatedAt: null } })
    await personalizationApi.set(false)
    const [url, body, config] = client.put.mock.calls[0]
    expect(url).toBe('/personalization')
    expect(body).toEqual({ enabled: false })
    expect(config.headers['X-Device-Id']).toBe(DEVICE)
  })

  it('clears data with DELETE /personalization/data', async () => {
    client.delete.mockResolvedValue({ status: 204 })
    await personalizationApi.clearData()
    const [url, config] = client.delete.mock.calls[0]
    expect(url).toBe('/personalization/data')
    expect(config.skipErrorDialog).toBe(true)
  })
})

describe('place rounding on the phone', () => {
  it('keeps 2 decimals (about 1 km)', () => {
    expect(roundCoordinate(23.588412)).toBe(23.59)
    expect(roundCoordinate(58.383219)).toBe(58.38)
    expect(roundCoordinate(-0.004)).toBe(-0)
  })

  it('sends only the rounded place, and keys the cache by it', async () => {
    client.get.mockResolvedValue({ data: page([]) })
    await homeFeedApi.getFeed({ section: 'all', location: { lat: 23.588412, lng: 58.383219 } })
    expect(client.get.mock.calls[0][1].params).toEqual({ section: 'all', limit: 20, lat: 23.59, lng: 58.38 })
    expect(homeLocationKey({ lat: 23.588412, lng: 58.383219 })).toBe(homeLocationKey({ lat: 23.5901, lng: 58.3799 }))
  })
})
