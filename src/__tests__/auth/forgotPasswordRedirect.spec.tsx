import { cleanup, fireEvent, render } from '@testing-library/react-native'
import ForgotPasswordScreen from '../../../app/(auth)/forgot-password'
import LoginScreen from '../../../app/(auth)/login'
import { authApi } from '../../api/auth'

const mockReplace = jest.fn()
const mockPush = jest.fn()

jest.mock('expo-router', () =>
  require('../helpers/mockExpoRouter').createExpoRouterMock({
    router: {
      replace: (...args: unknown[]) => mockReplace(...args),
      push: (...args: unknown[]) => mockPush(...args),
      back: jest.fn(),
    },
    useLocalSearchParams: () => ({ redirect: '/cars/new' }),
  }),
)
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null, MaterialCommunityIcons: () => null }))
jest.mock('../../api/auth', () => ({ authApi: { forgotPassword: jest.fn() } }))
jest.mock('../../services/googleAuth', () => ({ configureGoogleSignIn: jest.fn(), isGoogleSignInAvailable: () => false }))
jest.mock('../../services/appleAuth', () => ({ isAppleAuthAvailable: jest.fn().mockResolvedValue(false) }))

afterEach(async () => {
  await cleanup()
})

describe('forgetting the password on the way to a page', () => {
  async function sendCode() {
    ;(authApi.forgotPassword as jest.Mock).mockResolvedValue({ data: {} })
    const screen = await render(<ForgotPasswordScreen />)
    await fireEvent.changeText(screen.getByTestId('forgot-email-input'), 'someone@example.test')
    await fireEvent.press(screen.getByTestId('forgot-submit-btn'))
    return screen
  }

  it('keeps that page on the way from sign in', async () => {
    const screen = await render(<LoginScreen />)

    await fireEvent.press(screen.getByTestId('login-forgot-link'))

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(auth)/forgot-password', params: { redirect: '/cars/new' } })
  })

  it('keeps that page through the new password step', async () => {
    const screen = await sendCode()

    await fireEvent.press(await screen.findByTestId('forgot-success-reset-btn'))

    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/(auth)/reset-password',
      params: { email: 'someone@example.test', redirect: '/cars/new' },
    })
  })

  it('keeps that page when going back to sign in', async () => {
    const screen = await sendCode()

    await fireEvent.press(await screen.findByTestId('forgot-success-login-btn'))

    expect(mockReplace).toHaveBeenCalledWith('/(auth)/login?redirect=%2Fcars%2Fnew')
  })
})
