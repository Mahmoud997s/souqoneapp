import AsyncStorage from '@react-native-async-storage/async-storage'
import { authApi } from '../../api/auth'
import { clearAllUserData } from '../../services/clearUserData'
import { forgetSessionUser, readSessionUser, saveSessionUser } from '../../services/sessionUserCache'
import type { User } from '../../types/auth.types'
import { useAuthStore } from '../authStore'

const mockSecure = new Map<string, string>()

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecure.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => void mockSecure.set(key, value)),
  deleteItemAsync: jest.fn(async (key: string) => void mockSecure.delete(key)),
}))

jest.mock('../../api/auth', () => ({
  authApi: { me: jest.fn(), logout: jest.fn().mockResolvedValue(undefined) },
}))

jest.mock('../../api/users', () => ({ usersApi: { unregisterPushToken: jest.fn().mockResolvedValue(undefined) } }))
jest.mock('../../services/socket', () => ({ disconnectSocket: jest.fn() }))

jest.mock('../../utils/safeLog', () => ({ logWarn: jest.fn(), logError: jest.fn() }))

const saved: User = {
  id: 'user-1',
  email: 'saved@example.test',
  username: 'saved',
  role: 'USER',
  isVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
}
const fromServer: User = { ...saved, username: 'renamed' }
const me = authApi.me as jest.Mock
const answer = (user: User) => ({ data: { user } })
const settle = () => new Promise((resolve) => setImmediate(resolve))

/** A request the test answers when it chooses. */
function heldAnswer() {
  let resolve!: (value: unknown) => void
  me.mockImplementationOnce(() => new Promise((done) => { resolve = done }))
  return (value: unknown) => resolve(value)
}

beforeEach(async () => {
  jest.clearAllMocks()
  mockSecure.clear()
  useAuthStore.setState({ user: null, isLoggedIn: false, isLoading: true, sessionPendingRevalidate: false })
  await AsyncStorage.clear()
  mockSecure.set('accessToken', 'token')
  await saveSessionUser(saved)
})

describe('opening the app with a saved account', () => {
  it('is signed in before the server answers, then takes what it says', async () => {
    const respond = heldAnswer()

    await useAuthStore.getState().initialize()

    expect(useAuthStore.getState()).toMatchObject({ user: saved, isLoggedIn: true, isLoading: false })
    await settle()
    respond(answer(fromServer))
    await settle()
    expect(useAuthStore.getState()).toMatchObject({ user: fromServer, sessionPendingRevalidate: false })
    await expect(readSessionUser()).resolves.toEqual(fromServer)
  })

  it.each([
    ['there is no network', new Error('Network Error')],
    ['the server fails', Object.assign(new Error('Server Error'), { response: { status: 503 } })],
  ])('stays signed in and asks again later when %s', async (_case, failure) => {
    me.mockRejectedValueOnce(failure)

    await useAuthStore.getState().initialize()
    await settle()

    expect(useAuthStore.getState()).toMatchObject({ user: saved, isLoggedIn: true, sessionPendingRevalidate: true })
    me.mockResolvedValueOnce(answer(fromServer))
    await useAuthStore.getState().revalidateSession()
    expect(useAuthStore.getState()).toMatchObject({ user: fromServer, sessionPendingRevalidate: false })
  })

  it('signs out when the server rejected the session', async () => {
    me.mockImplementationOnce(async () => {
      await clearAllUserData()
      throw Object.assign(new Error('Unauthorized'), { response: { status: 401 } })
    })

    await useAuthStore.getState().initialize()
    await settle()

    expect(useAuthStore.getState()).toMatchObject({ user: null, isLoggedIn: false })
    await expect(readSessionUser()).resolves.toBeNull()
  })

  it('drops an answer that arrives after signing out', async () => {
    const respond = heldAnswer()
    await useAuthStore.getState().initialize()
    await settle()

    await useAuthStore.getState().logout()
    respond(answer(fromServer))
    await settle()

    expect(useAuthStore.getState()).toMatchObject({ user: null, isLoggedIn: false })
    await expect(readSessionUser()).resolves.toBeNull()
  })

  it('waits for the server when nothing was saved', async () => {
    await forgetSessionUser()
    me.mockResolvedValueOnce(answer(fromServer))

    await useAuthStore.getState().initialize()

    expect(useAuthStore.getState()).toMatchObject({ user: fromServer, isLoggedIn: true })
  })
})

describe('keeping the saved account up to date', () => {
  it('saves a change made in the app', async () => {
    useAuthStore.setState({ user: saved, isLoggedIn: true })

    useAuthStore.getState().updateUser({ username: 'edited' })
    await settle()

    await expect(readSessionUser()).resolves.toMatchObject({ username: 'edited' })
  })
})
