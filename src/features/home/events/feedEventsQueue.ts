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
 * The queue belongs to one viewer. It collects nothing until the smart home is on
 * for them, and another viewer never sends, or keeps, what it holds: the server
 * would count it as their taste. Events wait in memory and are saved when the app
 * goes to the background, so a phone offline keeps them for the next send. A batch
 * leaves the queue on 202 (taken) or 400 (refused, sending again would not help);
 * on 429, 5xx or no network it stays and goes with the next send.
 */
const STORAGE_KEY = 'souqone.home.eventsQueue'

interface SavedQueue {
  owner: string
  events: FeedEvent[]
}

let owner: string | null = null
let queue: FeedEvent[] = []
let loaded: Promise<void> | null = null
let sending: Promise<void> | null = null

function fresh(events: FeedEvent[], now: number): FeedEvent[] {
  return events.filter((e) => now - Date.parse(e.at) < MAX_EVENT_AGE_MS).slice(-MAX_QUEUED_EVENTS)
}

function savedEventsOf(viewer: string, raw: string | null): FeedEvent[] {
  if (!raw) return []
  const saved: Partial<SavedQueue> | null = JSON.parse(raw)
  return saved?.owner === viewer && Array.isArray(saved.events) ? saved.events : []
}

function loadSaved(viewer: string): Promise<void> {
  loaded ??= AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      // Saved events go first: they happened before anything queued since the start.
      if (owner === viewer) queue = fresh([...savedEventsOf(viewer, raw), ...queue], Date.now())
    })
    // A broken saved copy is dropped; new events still queue.
    .catch(() => undefined)
  return loaded
}

/** Empties the queue and deletes the saved copy. */
export async function clearFeedEvents(): Promise<void> {
  queue = []
  await AsyncStorage.removeItem(STORAGE_KEY)
}

/**
 * Hands the queue to the viewer the smart home is on for, or to nobody. It starts with what that viewer saved, never with
 * what another one left. At app start a signed-in user is a guest for a moment, so their saved copy stays until they are known.
 */
export function setFeedEventsOwner(viewer: string | null): void {
  if (viewer === owner) return
  owner = viewer
  queue = []
  loaded = null
  if (viewer) void loadSaved(viewer)
  else clearFeedEvents().catch(() => undefined)
}

/** Queues one event. Does nothing while the smart home is off. */
export function trackFeedEvent(event: FeedEventInput): void {
  if (!owner) return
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
  if (!owner) return Promise.resolve()
  sending ??= sendBatches(owner, maxBatches).finally(() => {
    sending = null
  })
  return sending
}

async function sendBatches(viewer: string, maxBatches: number): Promise<void> {
  await loadSaved(viewer)
  queue = fresh(queue, Date.now())
  for (let i = 0; i < maxBatches; i++) {
    if (!(await sendOneBatch())) return
  }
}

/** Saves what is still queued, for the next start. Called when the app goes to the background. */
export async function saveFeedEvents(): Promise<void> {
  if (!owner) return
  const viewer = owner
  await loadSaved(viewer)
  if (owner !== viewer) return
  const saved: SavedQueue = { owner: viewer, events: queue }
  try {
    if (queue.length === 0) await AsyncStorage.removeItem(STORAGE_KEY)
    else await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch {
    // Storage full or unavailable: the events stay in memory for this run.
  }
}

/** @internal */
export function __feedEventsForTests(): { readonly queue: FeedEvent[]; reset: () => void } {
  return {
    get queue() {
      return queue
    },
    reset: () => {
      owner = null
      queue = []
      loaded = null
      sending = null
    },
  }
}
