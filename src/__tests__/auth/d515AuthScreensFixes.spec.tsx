import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render, within } from '@testing-library/react-native'
import { OtpCodeInput, OTP_BOX_HEIGHT, OTP_BOX_RADIUS, OTP_BOX_WIDTH } from '../../components/auth/OtpCodeInput'
import LoginScreen from '../../../app/(auth)/login'
import ForgotPasswordScreen from '../../../app/(auth)/forgot-password'
import ResetPasswordScreen from '../../../app/(auth)/reset-password'
import VerifyEmailScreen from '../../../app/(auth)/verify-email'
import RegisterScreen from '../../../app/(auth)/register'
import { usePendingVerificationStore } from '../../store/pendingVerificationStore'
import { InputTypography } from '../../constants/typography'

const mockParams: { email?: string; redirect?: string } = { email: 'test%40souqone.om' }

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

describe('D-515 G7 — Auth screens fixes (N18, N19, N20)', () => {
  it('N19: OtpCodeInput centers digits horizontally & vertically inside 46x56 boxes with zero padding', async () => {
    const onChangeDigits = jest.fn()
    const view = await render(
      <OtpCodeInput
        digits={['1', '', '', '', '', '']}
        onChangeDigits={onChangeDigits}
        testIDPrefix="test-otp"
        accessibilityPrefix="رمز"
      />
    )

    const box0 = view.getByTestId('test-otp-box-0')
    const boxStyle = StyleSheet.flatten(box0.props.style)
    expect(boxStyle).toMatchObject({
      maxWidth: OTP_BOX_WIDTH,
      height: OTP_BOX_HEIGHT,
      borderRadius: OTP_BOX_RADIUS,
      ...InputTypography.headline.bold,
      textAlign: 'center',
      textAlignVertical: 'center',
      paddingVertical: 0,
      paddingHorizontal: 0,
      includeFontPadding: false,
      writingDirection: 'ltr',
    })
    expect(boxStyle.lineHeight).toBeUndefined()
    expect(StyleSheet.flatten(view.getByTestId('test-otp-row').props.style)).toMatchObject({
      flexDirection: 'row-reverse',
    })

    await fireEvent.changeText(box0, '123456')
    expect(onChangeDigits).toHaveBeenCalledWith(['1', '2', '3', '4', '5', '6'])
  })

  it('N18: RegisterScreen renders plain borderless 20pt checkboxes above submit', async () => {
    const view = await render(<RegisterScreen />)
    const ageCheckbox = view.getByTestId('register-age-checkbox')
    const ageRowStyle = StyleSheet.flatten(ageCheckbox.props.style)
    expect(ageRowStyle).toMatchObject({
      minHeight: 44,
      borderWidth: 0,
      backgroundColor: 'transparent',
    })
    expect(view.getByTestId('register-terms-checkbox')).toBeTruthy()
  })

  it('N20: primary submit buttons are pinned inside pinnedFooter (outside scroll) across login, reset, forgot, and verify', async () => {
    const loginView = await render(<LoginScreen />)
    const loginFooter = loginView.getByTestId('login-screen-shell-pinned-footer')
    const loginScroll = loginView.getByTestId('login-screen-shell-scroll')
    expect(within(loginFooter).getByTestId('login-submit-btn')).toBeTruthy()
    expect(within(loginScroll).queryByTestId('login-submit-btn')).toBeNull()

    mockParams.email = 'user%40souqone.om'
    const resetView = await render(<ResetPasswordScreen />)
    expect(resetView.getByTestId('reset-email-readonly')).toBeTruthy()
    expect(resetView.getByText('user@souqone.om')).toBeTruthy()
    expect(resetView.getByTestId('reset-otp-box-0')).toBeTruthy()
    expect(resetView.getByTestId('reset-otp-box-5')).toBeTruthy()
    const resetFooter = resetView.getByTestId('reset-screen-shell-pinned-footer')
    const resetScroll = resetView.getByTestId('reset-screen-shell-scroll')
    expect(within(resetFooter).getByTestId('reset-submit-btn')).toBeTruthy()
    expect(within(resetScroll).queryByTestId('reset-submit-btn')).toBeNull()
    expect(within(resetFooter).getByTestId('reset-login-link')).toBeTruthy()

    const forgotView = await render(<ForgotPasswordScreen />)
    const forgotFooter = forgotView.getByTestId('forgot-screen-shell-pinned-footer')
    const forgotScroll = forgotView.getByTestId('forgot-screen-shell-scroll')
    expect(within(forgotFooter).getByTestId('forgot-submit-btn')).toBeTruthy()
    expect(within(forgotScroll).queryByTestId('forgot-submit-btn')).toBeNull()
    expect(within(forgotFooter).getByTestId('forgot-login-link')).toBeTruthy()

    usePendingVerificationStore.setState({
      pending: { token: 'tok', email: 'v@souqone.om' } as never,
    })
    const verifyView = await render(<VerifyEmailScreen />)
    expect(verifyView.getByTestId('verify-otp-box-0')).toBeTruthy()
    const verifyFooter = verifyView.getByTestId('verify-screen-shell-pinned-footer')
    const verifyScroll = verifyView.getByTestId('verify-screen-shell-scroll')
    expect(within(verifyFooter).getByTestId('verify-submit-btn')).toBeTruthy()
    expect(within(verifyScroll).queryByTestId('verify-submit-btn')).toBeNull()
    expect(within(verifyFooter).getByTestId('verify-change-email-btn')).toBeTruthy()
  })
})
