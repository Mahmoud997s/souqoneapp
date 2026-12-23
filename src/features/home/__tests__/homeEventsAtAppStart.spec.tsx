import React from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { apiClient } from '../../../api/client'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedApi } from '../api/homeFeed'
import { SmartHomeCardDesignProvider } from '../components/SmartHomeCardDesignProvider'
import { __feedEventsForTests } from '../events/feedEventsQueue'
import { FLUSH_EVERY_MS } from '../events/feedEventTypes'

jest.mock('../../../api/client', () => ({ apiClient: { post: jest.fn(async () => ({ status: 202 })) } }))
jest.mock('../api/deviceId', () => ({ deviceIdHeaders: jest.fn(async () => ({})) }))
jest.mock('../api/homeFeed', () => ({ homeFeedApi: { getConfig: jest.fn() } }))

const SAVED_KEY = 'souqone.home.eventsQueue:u:1'

let client: QueryClient
/** The server's answers about the home, in the order it was asked; each waits for the test. */
let answers: ((enabled: boolean) => Promise<void>)[]

const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

const signInAs = (id: string) =>
  act(async () => useAuthStore.setState({ user: { id } as ReturnType<typeof useAuthStore.getState>['user'] }))

const sentIds = () =>
  jest.mocked(apiClient.post).mock.calls.flatMap(([, body]) => (body as { events: { entityId: string }[] }).events.map((e) => e.entityId))

/** Opens the app: nobody is known yet, so the server is asked about a guest first. */
async function openApp() {
  await render(
    <QueryClientProvider client={client}>
      <SmartHomeCardDesignProvider>{null}</SmartHomeCardDesignProvider>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  jest.clearAllMocks()
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })
  __feedEventsForTests().reset()
  await AsyncStorage.clear()
  const event = { type: 'open_detail', entityType: 'CAR', entityId: 'car-1', source: 'home', id: 'e1', at: new Date().toISOString() }
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify([event]))
  useAuthStore.setState({ user: null })
  answers = []
  jest.mocked(homeFeedApi.getConfig).mockImplementation(
    () =>
      new Promise((resolve) => {
        answers.push((enabled) => {
          resolve({ enabled })
          return pass(0)
        })
      }),
  )
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  jest.useFakeTimers()
})

afterEach(() => {
  client.clear()
  jest.useRealTimers()
})

describe('events a signed-in user saved before the app was closed', () => {
  it('are sent once the server lets them in, although the app was a guest and then nobody first', async () => {
    await openApp()
    await answers[0](true)

    await signInAs('1')
    expect(await AsyncStorage.getItem(SAVED_KEY)).toContain('car-1')
    await pass(FLUSH_EVERY_MS)
    expect(apiClient.post).not.toHaveBeenCalled()

    await answers[1](true)
    await pass(FLUSH_EVERY_MS)
    expect(sentIds()).toEqual(['car-1'])
  })

  it('are deleted when the server says the home is off for them', async () => {
    await openApp()
    await answers[0](true)
    await signInAs('1')

    await answers[1](false)

    expect(await AsyncStorage.getItem(SAVED_KEY)).toBeNull()
    await pass(FLUSH_EVERY_MS)
    expect(apiClient.post).not.toHaveBeenCalled()
  })
})
