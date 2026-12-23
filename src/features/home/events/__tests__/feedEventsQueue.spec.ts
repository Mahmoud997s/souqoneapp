import AsyncStorage from '@react-native-async-storage/async-storage'
import { apiClient } from '../../../../api/client'
import {
  __feedEventsForTests,
  clearFeedEvents,
  dropFeedEventsWith,
  flushFeedEvents,
  saveFeedEvents,
  setFeedEventsOwner,
  trackFeedEvent,
} from '../feedEventsQueue'
import { MAX_EVENT_AGE_MS, MAX_QUEUED_EVENTS } from '../feedEventTypes'

jest.mock('../../../../api/client', () => ({ apiClient: { post: jest.fn() } }))
jest.mock('../../api/deviceId', () => ({ deviceIdHeaders: jest.fn(async () => ({ 'X-Device-Id': 'device-1' })) }))
let mockUuid = 0
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => `event-id-${++mockUuid}`) }))

const post = (apiClient as unknown as { post: jest.Mock }).post
const UNOWNED_KEY = 'souqone.home.eventsQueue'
const savedOf = (viewer: string) => AsyncStorage.getItem(`${UNOWNED_KEY}:${viewer}`)
const sentIds = () => post.mock.calls.flatMap((call) => call[1].events.map((e: { entityId: string }) => e.entityId))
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
  it('collects nothing before the queue has a viewer', () => {
    trackFeedEvent(open(1))
    expect(queue()).toHaveLength(0)
  })

  it('gives each event an id and a time, and sends with the device id and no error toast', async () => {
    setFeedEventsOwner('u:1')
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
    setFeedEventsOwner('u:1')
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
    setFeedEventsOwner('u:1')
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
    setFeedEventsOwner('u:1')
    for (let i = 0; i < MAX_QUEUED_EVENTS + 20; i++) trackFeedEvent(open(i))
    expect(queue()).toHaveLength(MAX_QUEUED_EVENTS)
    expect(queue()[0]).toMatchObject({ entityId: 'car-20' })
  })

  it('does not send events older than 24 hours', async () => {
    setFeedEventsOwner('u:1')
    jest.useFakeTimers({ now: Date.now() - MAX_EVENT_AGE_MS - 1000 })
    trackFeedEvent(open(1))
    jest.useRealTimers()
    trackFeedEvent(open(2))
    post.mockResolvedValue({ status: 202 })
    await flushFeedEvents()
    expect(sentIds()).toEqual(['car-2'])
  })

  it('saves what is left for the next start, and reads it back first', async () => {
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(1))
    await saveFeedEvents()
    expect(await savedOf('u:1')).toContain('car-1')

    __feedEventsForTests().reset()
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(2))
    post.mockResolvedValue({ status: 202 })
    await flushFeedEvents()
    expect(sentIds()).toEqual(['car-1', 'car-2'])
  })

  it("never sends one viewer's events as another's", async () => {
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(1))
    await saveFeedEvents()

    setFeedEventsOwner('u:2')
    trackFeedEvent(open(2))
    post.mockResolvedValue({ status: 202 })
    await flushFeedEvents()

    expect(sentIds()).toEqual(['car-2'])
  })

  it('reads a saved copy back only for the viewer who left it, also when the app starts as a guest', async () => {
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(1))
    await saveFeedEvents()
    __feedEventsForTests().reset()
    post.mockResolvedValue({ status: 202 })

    setFeedEventsOwner('guest')
    await flushFeedEvents()
    expect(post).not.toHaveBeenCalled()

    setFeedEventsOwner('u:1')
    await flushFeedEvents()
    expect(sentIds()).toEqual(['car-1'])
  })

  it('sends nothing more of a viewer who left between two batches', async () => {
    setFeedEventsOwner('u:1')
    for (let i = 0; i < 60; i++) trackFeedEvent(open(i))
    post.mockImplementationOnce(async () => {
      setFeedEventsOwner('u:2')
      return { status: 202 }
    })

    await flushFeedEvents(5)

    expect(post).toHaveBeenCalledTimes(1)
  })

  it("keeps a viewer's saved events while another one uses the phone and saves", async () => {
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(1))
    await saveFeedEvents()

    setFeedEventsOwner('guest')
    await saveFeedEvents()
    trackFeedEvent(open(2))
    await saveFeedEvents()

    expect(await savedOf('u:1')).toContain('car-1')
    expect(await savedOf('guest')).toContain('car-2')
  })

  it('drops the events an earlier version saved without an owner', async () => {
    await AsyncStorage.setItem(UNOWNED_KEY, JSON.stringify([{ ...open(1), id: 'old', at: new Date().toISOString() }]))

    setFeedEventsOwner('u:1')
    await flushFeedEvents()

    expect(post).not.toHaveBeenCalled()
    expect(await AsyncStorage.getItem(UNOWNED_KEY)).toBeNull()
  })

  it("clearing drops every viewer's events, and goes on collecting", async () => {
    setFeedEventsOwner('guest')
    trackFeedEvent(open(1))
    await saveFeedEvents()
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(2))
    await saveFeedEvents()

    await clearFeedEvents()

    expect(queue()).toHaveLength(0)
    expect(await savedOf('guest')).toBeNull()
    expect(await savedOf('u:1')).toBeNull()
    trackFeedEvent(open(3))
    expect(queue()).toHaveLength(1)
  })

  it('clearing while the phone still reads the saved copy does not bring it back', async () => {
    setFeedEventsOwner('u:1')
    trackFeedEvent(open(1))
    await saveFeedEvents()
    __feedEventsForTests().reset()

    setFeedEventsOwner('u:1')
    await clearFeedEvents()
    await flushFeedEvents()

    expect(queue()).toHaveLength(0)
    expect(post).not.toHaveBeenCalled()
  })
})

describe('a privacy change (clear my data, or the interests switch)', () => {
  beforeEach(() => {
    setFeedEventsOwner('u:1')
    post.mockResolvedValue({ status: 202 })
  })

  it('drops the waiting and the saved events once the server saved the change, and sends none of them', async () => {
    trackFeedEvent(open(1))
    await saveFeedEvents()

    expect(await dropFeedEventsWith(async () => 'saved')).toBe('saved')
    await flushFeedEvents()

    expect(queue()).toHaveLength(0)
    expect(await savedOf('u:1')).toBeNull()
    expect(post).not.toHaveBeenCalled()
  })

  it('sends nothing while the server saves, also what the user did meanwhile', async () => {
    trackFeedEvent(open(1))
    await dropFeedEventsWith(async () => {
      trackFeedEvent(open(2))
      await flushFeedEvents()
    })
    await flushFeedEvents()
    expect(post).not.toHaveBeenCalled()
  })

  it('lets the batch on its way arrive before the server deletes, and stops the batches after it', async () => {
    for (let i = 0; i < 60; i++) trackFeedEvent(open(i))
    const order: string[] = []
    let arrive = () => {}
    post.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          arrive = () => {
            order.push('batch arrived')
            resolve({ status: 202 })
          }
        })
    )
    const sending = flushFeedEvents(5)
    await new Promise(setImmediate)

    const change = dropFeedEventsWith(async () => void order.push('server deleted'))
    await new Promise(setImmediate)
    arrive()
    await Promise.all([sending, change])

    expect(order).toEqual(['batch arrived', 'server deleted'])
    expect(post).toHaveBeenCalledTimes(1)
    expect(queue()).toHaveLength(0)
  })

  it('keeps the events and goes on sending when the change failed', async () => {
    trackFeedEvent(open(1))
    await expect(dropFeedEventsWith(() => Promise.reject(httpError(503)))).rejects.toThrow('http')
    await flushFeedEvents()
    expect(sentIds()).toEqual(['car-1'])
  })

  it('collects and sends again after it', async () => {
    trackFeedEvent(open(1))
    await dropFeedEventsWith(async () => undefined)
    trackFeedEvent(open(2))
    await flushFeedEvents()
    expect(sentIds()).toEqual(['car-2'])
  })
})
