import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import SplashScreen from '../../../app/index'
import OnboardingScreen from '../../../app/(auth)/onboarding'
import { markOnboardingSeen, readOnboardingSeen } from '../../features/onboarding/onboardingStore'
import { useAuthStore } from '../../store/authStore'

const mockReplace = jest.fn()

jest.mock('expo-router', () => ({ router: { replace: (...args: unknown[]) => mockReplace(...args) } }))
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }))

beforeEach(async () => {
  jest.clearAllMocks()
  useAuthStore.setState({ isLoggedIn: false, isGuest: false })
  await AsyncStorage.clear()
})

afterEach(async () => {
  await cleanup()
  jest.useRealTimers()
})

describe('where the start screen leads', () => {
  it.each([
    ['a member', { isLoggedIn: true, hasSeen: false }, '/(tabs)', false],
    ['a visitor who has seen the introduction', { isLoggedIn: false, hasSeen: true }, '/(tabs)', true],
    ['a new visitor', { isLoggedIn: false, hasSeen: false }, '/(auth)/onboarding', false],
  ])('takes %s to the right page', async (_who, { isLoggedIn, hasSeen }, destination, asGuest) => {
    if (hasSeen) await markOnboardingSeen()
    useAuthStore.setState({ isLoggedIn })
    jest.useFakeTimers()

    await render(<SplashScreen />)
    await act(async () => {
      await jest.advanceTimersByTimeAsync(999)
    })
    expect(mockReplace).not.toHaveBeenCalled()
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1)
    })

    expect(mockReplace).toHaveBeenCalledWith(destination)
    expect(useAuthStore.getState().isGuest).toBe(asGuest)
  })
})

describe('leaving the introduction', () => {
  it.each(['onboarding-guest-pill', 'onboarding-skip-btn', 'onboarding-login-link'])(
    'is remembered when leaving by %s',
    async (exit) => {
      const screen = await render(<OnboardingScreen />)

      await fireEvent.press(screen.getByTestId(exit))

      await expect(readOnboardingSeen()).resolves.toBe(true)
    },
  )

  it('is remembered after the last slide', async () => {
    const screen = await render(<OnboardingScreen />)

    for (let slide = 0; slide < 3; slide++) await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))

    await expect(readOnboardingSeen()).resolves.toBe(true)
  })

  it('is not remembered while still reading it', async () => {
    const screen = await render(<OnboardingScreen />)

    await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))

    await expect(readOnboardingSeen()).resolves.toBe(false)
  })
})
