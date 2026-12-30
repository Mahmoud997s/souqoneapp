import { renderHook, act } from '@testing-library/react-native'
import { useAccountSwitches } from '../../hooks/useAccountSwitches'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../api/auth'
import { usersApi } from '../../api/users'
import type { User } from '../../types/auth.types'

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(async () => 'token') }))
jest.mock('../../services/socket', () => ({ disconnectSocket: jest.fn() }))
jest.mock('../../api/auth', () => ({ authApi: { me: jest.fn() } }))
jest.mock('../../api/users', () => ({ usersApi: { updateProfile: jest.fn() } }))
jest.mock('../../store/toastStore', () => ({ toastService: { show: jest.fn() } }))

const account: User = {
  id: 'user-1',
  email: 'saved@example.test',
  username: 'saved',
  role: 'USER',
  isVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  pushMessagesEnabled: true,
}
const settle = () => new Promise((resolve) => setImmediate(resolve))

/** A request the test answers when it chooses. */
function held(request: jest.Mock) {
  let resolve!: (value: unknown) => void
  request.mockImplementationOnce(() => new Promise((done) => { resolve = done }))
  return async (value: unknown) => {
    await act(async () => {
      resolve(value)
      await settle()
    })
  }
}

const shown = () => useAuthStore.getState().user?.pushMessagesEnabled
/** What the server said about the account before it saved the press. */
const oldAnswer = { data: { user: account } }

async function start() {
  useAuthStore.setState({ user: account, isLoggedIn: true, sessionPendingRevalidate: true })
  const save = held(usersApi.updateProfile as jest.Mock)
  const answerMe = held(authApi.me as jest.Mock)
  const { result } = await renderHook(() => useAccountSwitches())
  const press = async (value: boolean) => {
    await act(async () => {
      void result.current.set('pushMessagesEnabled', value)
      await settle()
    })
  }
  const ask = async () => {
    await act(async () => {
      void useAuthStore.getState().revalidateSession()
      await settle()
    })
  }
  return { save, answerMe, press, ask }
}

describe('a switch of the account keeps what the server saved', () => {
  beforeEach(() => jest.clearAllMocks())

  it('over an answer asked for before the press that comes after the save', async () => {
    const { save, answerMe, press, ask } = await start()
    await ask()
    await press(false)
    await save({})
    await answerMe(oldAnswer)
    expect(shown()).toBe(false)
  })

  it('over an answer asked for before the press that comes before the save ends', async () => {
    const { save, answerMe, press, ask } = await start()
    await ask()
    await press(false)
    await answerMe(oldAnswer)
    expect(shown()).toBe(false)
    await save({})
    expect(shown()).toBe(false)
  })

  it('over an old answer to a question asked while it was being saved', async () => {
    const { save, answerMe, press, ask } = await start()
    await press(false)
    await ask()
    await answerMe(oldAnswer)
    await save({})
    expect(shown()).toBe(false)
  })

  it('and still takes what the server says when it is asked afterwards', async () => {
    const { save, answerMe, press, ask } = await start()
    await press(false)
    await save({})
    await ask()
    await answerMe(oldAnswer)
    expect(shown()).toBe(true)
  })

  it('sends one save at a time for the same switch', async () => {
    const { save, press } = await start()
    await press(false)
    await press(true)
    expect(usersApi.updateProfile).toHaveBeenCalledTimes(1)
    expect(shown()).toBe(false)
    await save({})
  })
})
