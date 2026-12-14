import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Crypto from 'expo-crypto'
import { apiClient } from '../../../api/client'
import { deviceIdHeaders } from '../api/deviceId'
import {
  MAX_EVENTS_PER_BATCH,
  MAX_EVENT_AGE_MS,
  MAX_QUEUED_EVENTS,
  type FeedEvent,
  type FeedEventInput,
} from './feedEventTypes'

/**
 * The app's event queue (plan 6.4, contract section 7).
 *
 * Collects nothing until the smart home is on for this viewer: while it is off
 * the queue is empty and the saved copy is deleted (privacy rule for the old
 * home). Events wait in memory and are saved when the app goes to the
 * background, so a phone offline keeps them for the next send. A batch leaves
 * the queue on 202 (taken) or 400 (refused, sending again would not help);
 * on 429, 5xx or no network it stays and goes with the next send.
 */
const STORAGE_KEY = 'souqone.home.eventsQueue'

let enabled = false
let queue: FeedEvent[] = []
let loaded: Promise<void> | null = null
let sending: Promise<void> | null = null

function fresh(events: FeedEvent[], now: number): FeedEvent[] {
  return events.filter((e) => now - Date.parse(e.at) < MAX_EVENT_AGE_MS).slice(-MAX_QUEUED_EVENTS)
}

function loadSaved(): Promise<void> {
  if (!loaded) {
    loaded = (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY)
        const saved = raw ? (JSON.parse(raw) as unknown) : []
        if (Array.isArray(saved) && enabled) {
          // Saved events go first: they happened before anything queued since the start.
          queue = fresh([...(saved as FeedEvent[]), ...queue], Date.now())
        }
      } catch {
        // A broken saved copy is dropped; new events still queue.
      }
    })()
  }
  return loaded
}

/** Turned on and off with the smart home flag. Off empties the queue and deletes the saved copy. */
export function setFeedEventsEnabled(on: boolean): void {
  if (on === enabled) return
  enabled = on
  if (on) {
    void loadSaved()
    return
  }
  queue = []
  loaded = null
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined)
}

export function isFeedEventsEnabled(): boolean {
  return enabled
}

/** Queues one event. Does nothing while the smart home is off. */
export function trackFeedEvent(event: FeedEventInput): void {
  if (!enabled) return
  queue.push({ ...event, id: Crypto.randomUUID(), at: new Date().toISOString() } as FeedEvent)
  if (queue.length > MAX_QUEUED_EVENTS) queue.splice(0, queue.length - MAX_QUEUED_EVENTS)
}

function statusOf(error: unknown): number | null {
  const status = (error as { response?: { status?: unknown } })?.response?.status
  return typeof status === 'number' ? status : null
}

async function sendOneBatch(): Promise<boolean> {
  const batch = queue.slice(0, MAX_EVENTS_PER_BATCH)
  if (batch.length === 0) return false
  let drop: boolean
  try {
    await apiClient.post('/events', { events: batch }, {
      headers: await deviceIdHeaders(),
      skipErrorDialog: true,
    } as any)
    drop = true
  } catch (error) {
    drop = statusOf(error) === 400
  }
  if (!drop) return false
  const sent = new Set(batch.map((e) => e.id))
  queue = queue.filter((e) => !sent.has(e.id))
  return true
}

/**
 * Sends what is queued, a batch of up to 50 at a time, one send at a time.
 * Stops at the first batch that has to wait. `maxBatches` keeps a regular send
 * small; going to the background sends a few more.
 */
export function flushFeedEvents(maxBatches = 1): Promise<void> {
  if (!enabled) return Promise.resolve()
  if (!sending) {
    sending = (async () => {
      try {
        await loadSaved()
        queue = fresh(queue, Date.now())
        for (let i = 0; i < maxBatches && enabled; i++) {
          if (!(await sendOneBatch())) break
        }
      } finally {
        sending = null
      }
    })()
  }
  return sending
}

/** Saves what is still queued, for the next start. Called when the app goes to the background. */
export async function saveFeedEvents(): Promise<void> {
  if (!enabled) return
  try {
    await loadSaved()
    if (queue.length === 0) await AsyncStorage.removeItem(STORAGE_KEY)
    else await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(queue))
  } catch {
    // Storage full or unavailable: the events stay in memory for this run.
  }
}

/** Tests only. */
export function __feedEventsForTests(): { readonly queue: FeedEvent[]; reset: () => void } {
  return {
    get queue() {
      return queue
    },
    reset: () => {
      enabled = false
      queue = []
      loaded = null
      sending = null
    },
  }
}
