import React from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, render } from '@testing-library/react-native'
import { apiClient } from '../../../api/client'
import { useAuthStore } from '../../../store/authStore'
import { __feedEventsForTests } from '../events/feedEventsQueue'
import { FLUSH_EVERY_MS } from '../events/feedEventTypes'
import { HomeFeedEventsPump } from '../events/HomeFeedEventsPump'

jest.mock('../../../api/client', () => ({ apiClient: { post: jest.fn(async () => ({ status: 202 })) } }))
jest.mock('../../../services/deviceId', () => ({ deviceIdHeaders: jest.fn(async () => ({})) }))

const SAVED_KEY = 'souqone.home.eventsQueue:u:1'

const pass = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

const signInAs = (id: string) =>
  act(async () => useAuthStore.setState({ user: { id } as ReturnType<typeof useAuthStore.getState>['user'] }))

const sentIds = () =>
  jest.mocked(apiClient.post).mock.calls.flatMap(([, body]) => (body as { events: { entityId: string }[] }).events.map((e) => e.entityId))

beforeEach(async () => {
  jest.clearAllMocks()
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })
  __feedEventsForTests().reset()
  await AsyncStorage.clear()
  const event = { type: 'open_detail', entityType: 'CAR', entityId: 'car-1', source: 'home', id: 'e1', at: new Date().toISOString() }
  await AsyncStorage.setItem(SAVED_KEY, JSON.stringify([event]))
  useAuthStore.setState({ user: null })
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('events a signed-in user saved before the app was closed', () => {
  it('wait while the app does not know them yet, and are sent as theirs once it does', async () => {
    await render(<HomeFeedEventsPump />)
    await pass(FLUSH_EVERY_MS)
    expect(apiClient.post).not.toHaveBeenCalled()
    expect(await AsyncStorage.getItem(SAVED_KEY)).toContain('car-1')

    await signInAs('1')
    await pass(FLUSH_EVERY_MS)
    expect(sentIds()).toEqual(['car-1'])
  })
})
