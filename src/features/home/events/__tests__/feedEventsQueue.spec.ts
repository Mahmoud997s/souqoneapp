import AsyncStorage from '@react-native-async-storage/async-storage'
import { apiClient } from '../../../../api/client'
import {
  __feedEventsForTests,
  flushFeedEvents,
  isFeedEventsEnabled,
  saveFeedEvents,
  setFeedEventsEnabled,
  trackFeedEvent,
} from '../feedEventsQueue'
import { MAX_EVENT_AGE_MS, MAX_QUEUED_EVENTS } from '../feedEventTypes'

jest.mock('../../../../api/client', () => ({ apiClient: { post: jest.fn() } }))
jest.mock('../../api/deviceId', () => ({ deviceIdHeaders: jest.fn(async () => ({ 'X-Device-Id': 'device-1' })) }))
let mockUuid = 0
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => `event-id-${++mockUuid}`) }))

const post = (apiClient as unknown as { post: jest.Mock }).post
const KEY = 'souqone.home.eventsQueue'
const open = (n: number) => ({ type: 'open_detail' as const, entityType: 'CAR' as const, entityId: `car-${n}`, source: 'home' as const })
const httpError = (status: number) => Object.assign(new Error('http'), { response: { status } })
const queue = () => __feedEventsForTests().queue

beforeEach(async () => {
  jest.clearAllMocks()
  mockUuid = 0
  __feedEventsForTests().reset()
  await AsyncStorage.clear()
})

describe('feed events queue (contract section 7)', () => {
  it('collects nothing while the smart home is off', () => {
    trackFeedEvent(open(1))
    expect(isFeedEventsEnabled()).toBe(false)
    expect(queue()).toHaveLength(0)
  })

  it('gives each event an id and a time, and sends with the device id and no error toast', async () => {
    setFeedEventsEnabled(true)
    trackFeedEvent(open(1))
    expect(queue()[0]).toMatchObject({ id: 'event-id-1', type: 'open_detail', entityId: 'car-1' })
    expect(Number.isNaN(Date.parse(queue()[0].at))).toBe(false)

    post.mockResolvedValueOnce({ status: 202 })
    await flushFeedEvents()
    const [url, body, config] = post.mock.calls[0]
    expect(url).toBe('/events')
    expect(body.events).toHaveLength(1)
    expect(config.headers['X-Device-Id']).toBe('device-1')
    expect(config.skipErrorDialog).toBe(true)
    expect(queue()).toHaveLength(0)
  })

  it('sends at most 50 events a batch', async () => {
    setFeedEventsEnabled(true)
    for (let i = 0; i < 120; i++) trackFeedEvent(open(i))
    post.mockResolvedValue({ status: 202 })
    await flushFeedEvents()
    expect(post).toHaveBeenCalledTimes(1)
    expect(post.mock.calls[0][1].events).toHaveLength(50)
    expect(queue()).toHaveLength(70)
    await flushFeedEvents(5)
    expect(post).toHaveBeenCalledTimes(3)
    expect(queue()).toHaveLength(0)
  })

  it('drops a batch the server refused (400), and keeps it on 429, 5xx or no network', async () => {
    setFeedEventsEnabled(true)
    trackFeedEvent(open(1))
    for (const error of [httpError(429), httpError(503), new Error('Network Error')]) {
      post.mockRejectedValueOnce(error)
      await flushFeedEvents()
      expect(queue()).toHaveLength(1)
    }
    post.mockRejectedValueOnce(httpError(400))
    await flushFeedEvents()
    expect(queue()).toHaveLength(0)
  })

  it('keeps at most 500 events, the newest', () => {
    setFeedEventsEnabled(true)
    for (let i = 0; i < MAX_QUEUED_EVENTS + 20; i++) trackFeedEvent(open(i))
    expect(queue()).toHaveLength(MAX_QUEUED_EVENTS)
    expect(queue()[0]).toMatchObject({ entityId: 'car-20' })
  })

  it('does not send events older than 24 hours', async () => {
    setFeedEventsEnabled(true)
    jest.useFakeTimers({ now: Date.now() - MAX_EVENT_AGE_MS - 1000 })
    trackFeedEvent(open(1))
    jest.useRealTimers()
    trackFeedEvent(open(2))
    post.mockResolvedValue({ status: 202 })
    await flushFeedEvents()
    expect(post.mock.calls[0][1].events.map((e: { entityId: string }) => e.entityId)).toEqual(['car-2'])
  })

  it('saves what is left for the next start, and reads it back first', async () => {
    setFeedEventsEnabled(true)
    trackFeedEvent(open(1))
    await saveFeedEvents()
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) as string)).toHaveLength(1)

    __feedEventsForTests().reset()
    setFeedEventsEnabled(true)
    trackFeedEvent(open(2))
    post.mockResolvedValue({ status: 202 })
    await flushFeedEvents()
    expect(post.mock.calls[0][1].events.map((e: { entityId: string }) => e.entityId)).toEqual(['car-1', 'car-2'])
  })

  it('turning off empties the queue and deletes the saved copy', async () => {
    setFeedEventsEnabled(true)
    trackFeedEvent(open(1))
    await saveFeedEvents()
    setFeedEventsEnabled(false)
    expect(queue()).toHaveLength(0)
    await Promise.resolve()
    expect(await AsyncStorage.getItem(KEY)).toBeNull()
    await flushFeedEvents()
    expect(post).not.toHaveBeenCalled()
  })
})
