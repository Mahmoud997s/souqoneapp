import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Crypto from 'expo-crypto'
import { apiClient } from '../../../api/client'
import { removeStoredKeys } from '../../../utils/removeStoredKeys'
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
 * The queue belongs to one viewer: another one never sends what it holds: the server would count it
 * as their taste. Events wait in memory and are saved, under a key of that viewer's
 * own, when the app goes to the background, so a phone offline keeps them for the
 * next send. A batch leaves the queue on 202 (taken) or 400 (refused, sending again
 * would not help); on 429, 5xx or no network it stays and goes with the next send.
 */
const STORAGE_PREFIX = 'souqone.home.eventsQueue'
/** Earlier versions saved here without saying whose events they were, so nobody can send them. */
const UNOWNED_KEY = STORAGE_PREFIX
const savedKey = (viewer: string) => `${STORAGE_PREFIX}:${viewer}`

let owner: string | null = null
let queue: FeedEvent[] = []
let loaded: Promise<void> | null = null
let sending: Promise<void> | null = null
/** How many privacy changes are running. Nothing is sent meanwhile. */
let holds = 0

function fresh(events: FeedEvent[], now: number): FeedEvent[] {
  return events.filter((e) => now - Date.parse(e.at) < MAX_EVENT_AGE_MS).slice(-MAX_QUEUED_EVENTS)
}

function parseSaved(raw: string | null): FeedEvent[] {
  const saved: unknown = raw ? JSON.parse(raw) : null
  return Array.isArray(saved) ? saved : []
}

function loadSaved(viewer: string): Promise<void> {
  if (loaded) return loaded
  AsyncStorage.removeItem(UNOWNED_KEY).catch(() => undefined)
  const load: Promise<void> = AsyncStorage.getItem(savedKey(viewer))
    .then((raw) => {
      // The queue changed hands, or was emptied, while the phone was reading.
      if (loaded !== load) return
      // Saved events go first: they happened before anything queued since the start.
      queue = fresh([...parseSaved(raw), ...queue], Date.now())
    })
    // A broken saved copy is dropped; new events still queue.
    .catch(() => undefined)
  loaded = load
  return load
}

/** Deletes every viewer's events, when the account leaves this phone. */
export async function clearFeedEvents(): Promise<void> {
  queue = []
  // Nothing is left to read back into the queue.
  loaded = Promise.resolve()
  await removeStoredKeys(STORAGE_PREFIX)
}

/**
 * Runs a privacy change on the server and drops every event from before it. An event sent after the
 * server deleted the viewer's data would put it back, so the batch on its way arrives first and no
 * other leaves. When the change fails, the events stay and go with the next send.
 */
export async function dropFeedEventsWith<T>(change: () => Promise<T>): Promise<T> {
  holds += 1
  try {
    await sending
    const result = await change()
    await clearFeedEvents()
    return result
  } finally {
    holds -= 1
  }
}

/**
 * Hands the queue to the viewer on this phone.
 * It starts with what that viewer saved. Nothing saved is deleted here: at app start a signed-in user is a guest first.
 */
export function setFeedEventsOwner(viewer: string): void {
  if (viewer === owner) return
  owner = viewer
  queue = []
  loaded = null
  void loadSaved(viewer)
}

/** Queues one event. Does nothing before the queue has a viewer. */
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
    if (holds > 0 || !(await sendOneBatch())) return
  }
}

/** Saves what is still queued, for the next start. Called when the app goes to the background. */
export async function saveFeedEvents(): Promise<void> {
  if (!owner) return
  const viewer = owner
  await loadSaved(viewer)
  if (owner !== viewer) return
  try {
    if (queue.length === 0) await AsyncStorage.removeItem(savedKey(viewer))
    else await AsyncStorage.setItem(savedKey(viewer), JSON.stringify(queue))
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
      holds = 0
    },
  }
}
