import { Text, TouchableOpacity, View } from 'react-native'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import { useAuthFieldErrors } from '../features/auth/hooks/useAuthFieldErrors'
import { useDeferredPostAuthRedirect } from '../features/auth/hooks/useDeferredPostAuthRedirect'
import { toastService } from '../store/toastStore'
import { AGE_CONFIRMATION_REQUIRED_MESSAGE_AR } from '../utils/termsAndContentErrors'
import { notifyAgeConfirmationRequired } from '../utils/termsConsentFeedback'

const mockRouterReplace = jest.fn()

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  },
}))

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Warning: 'warning' },
}))

jest.mock('../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
  },
}))

function RedirectHarness({ redirect }: { redirect?: string }) {
  const scheduleRedirect = useDeferredPostAuthRedirect(redirect)
  return (
    <TouchableOpacity testID="trigger-redirect" onPress={scheduleRedirect}>
      <Text>go</Text>
    </TouchableOpacity>
  )
}

function FieldErrorsHarness() {
  const { errors, setErrors, generalError, setGeneralError, clearFieldError } = useAuthFieldErrors()
  return (
    <View>
      <Text testID="err-email">{errors.email ?? ''}</Text>
      <Text testID="err-password">{errors.password ?? ''}</Text>
      <Text testID="err-general">{generalError}</Text>
      <TouchableOpacity
        testID="seed-errors"
        onPress={() => {
          setErrors({ email: 'bad email', password: 'bad pw' })
          setGeneralError('server failed')
        }}
      >
        <Text>seed</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="clear-email" onPress={() => clearFieldError('email')}>
        <Text>clear</Text>
      </TouchableOpacity>
    </View>
  )
}

describe('D-419f Finding 2: shared auth hooks & age consent feedback', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(async () => {
    await cleanup()
    jest.useRealTimers()
  })

  it('fires router.replace once after 100ms with resolved redirect target', async () => {
    jest.useFakeTimers()
    const screen = await render(<RedirectHarness redirect="/cars/42" />)
    await fireEvent.press(screen.getByTestId('trigger-redirect'))

    await act(async () => {
      jest.advanceTimersByTime(99)
    })
    expect(mockRouterReplace).not.toHaveBeenCalled()

    await act(async () => {
      jest.advanceTimersByTime(1)
    })
    expect(mockRouterReplace).toHaveBeenCalledTimes(1)
    expect(mockRouterReplace).toHaveBeenCalledWith('/cars/42')
  })

  it('cancels pending redirect timer when unmounted before 100ms', async () => {
    jest.useFakeTimers()
    const screen = await render(<RedirectHarness redirect="/cars/99" />)
    await fireEvent.press(screen.getByTestId('trigger-redirect'))

    await screen.unmount()

    await act(async () => {
      jest.advanceTimersByTime(500)
    })
    expect(mockRouterReplace).not.toHaveBeenCalled()
  })

  it('notifyAgeConfirmationRequired shows warning toast with AGE_CONFIRMATION_REQUIRED_MESSAGE_AR and haptic', () => {
    notifyAgeConfirmationRequired()

    expect(toastService.show).toHaveBeenCalledTimes(1)
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'warning',
      title: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
    })
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Warning
    )
  })

  it('notifyAgeConfirmationRequired does not throw when haptics fail', () => {
    ;(Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(new Error('no haptics'))
    expect(() => notifyAgeConfirmationRequired()).not.toThrow()
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'warning',
      title: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
    })
  })

  it('useAuthFieldErrors clears only the targeted field error and generalError', async () => {
    const screen = await render(<FieldErrorsHarness />)
    await fireEvent.press(screen.getByTestId('seed-errors'))
    expect(screen.getByTestId('err-email').props.children).toBe('bad email')
    expect(screen.getByTestId('err-password').props.children).toBe('bad pw')
    expect(screen.getByTestId('err-general').props.children).toBe('server failed')

    await fireEvent.press(screen.getByTestId('clear-email'))
    expect(screen.getByTestId('err-email').props.children).toBe('')
    expect(screen.getByTestId('err-password').props.children).toBe('bad pw')
    expect(screen.getByTestId('err-general').props.children).toBe('')
  })
})
