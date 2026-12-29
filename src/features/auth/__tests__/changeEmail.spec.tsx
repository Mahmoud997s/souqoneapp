import React from 'react'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { authApi } from '../../../api/auth'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { usePendingVerificationStore } from '../../../store/pendingVerificationStore'
import { VerifyEmailPage } from '../pages/VerifyEmailPage'

jest.mock('expo-router', () => require('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock())
jest.mock('../../../api/auth', () => ({
  authApi: { changeEmail: jest.fn(), verifyEmail: jest.fn(), resendVerification: jest.fn() },
}))

const WAIT = AUTH_COPY.verify.resendWaitPrefix

beforeEach(() => {
  jest.clearAllMocks()
  usePendingVerificationStore.setState({ pending: { email: 'old@example.test', token: 'old-token' } })
})

afterEach(async () => {
  await cleanup()
  jest.useRealTimers()
})

async function openWindow(typed: string) {
  const screen = await render(<VerifyEmailPage />)
  await fireEvent.press(screen.getByTestId('verify-change-email-btn'))
  await fireEvent.changeText(screen.getByTestId('change-email-input'), typed)
  await act(async () => {
    await fireEvent.press(screen.getByTestId('change-email-submit'))
  })
  return screen
}

describe('changing the address on the email check', () => {
  it('moves the check to the new address and its new token, and closes the window', async () => {
    ;(authApi.changeEmail as jest.Mock).mockResolvedValue({
      data: { requiresVerification: true, verificationToken: 'new-token', emailSent: true, user: { email: 'new@example.test' } },
    })

    const screen = await openWindow(' New@Example.test ')

    expect(authApi.changeEmail).toHaveBeenCalledWith('new@example.test', 'old-token')
    await waitFor(() => expect(screen.queryByTestId('change-email-input')).toBeNull())
    expect(usePendingVerificationStore.getState().pending).toEqual({ email: 'new@example.test', token: 'new-token' })
    expect(screen.getByTestId('verify-state-detail').props.children).toBe('new@example.test')
    expect(screen.queryByTestId('verify-error-text')).toBeNull()
  })

  it('says so under the code when the account moved but no code went out', async () => {
    ;(authApi.changeEmail as jest.Mock).mockResolvedValue({
      data: { requiresVerification: true, verificationToken: 'new-token', emailSent: false, user: { email: 'new@example.test' } },
    })

    const screen = await openWindow('new@example.test')

    expect((await screen.findByTestId('verify-error-text')).props.children).toBe(MESSAGES.resendFallbackError)
  })

  it('keeps the window open with the server\'s reason when it refuses the address', async () => {
    ;(authApi.changeEmail as jest.Mock).mockRejectedValue({
      response: { status: 400, data: { code: 'EMAIL_TAKEN', message: 'البريد الإلكتروني مستخدم بالفعل' } },
    })

    const screen = await openWindow('taken@example.test')

    expect((await screen.findByTestId('change-email-input-error')).props.children).toBe('البريد الإلكتروني مستخدم بالفعل')
    expect(usePendingVerificationStore.getState().pending?.email).toBe('old@example.test')
  })

  it.each([
    ['', MESSAGES.emailEmpty],
    ['not-an-address', MESSAGES.emailInvalid],
  ])('asks nothing of the server for "%s"', async (typed, message) => {
    const screen = await openWindow(typed)

    expect(screen.getByTestId('change-email-input-error').props.children).toBe(message)
    expect(authApi.changeEmail).not.toHaveBeenCalled()
  })
})

describe('asking for another code', () => {
  it('waits a minute, asks once, then starts the wait again', async () => {
    jest.useFakeTimers()
    ;(authApi.resendVerification as jest.Mock).mockResolvedValue({ data: {} })
    const screen = await render(<VerifyEmailPage />)
    const passSeconds = async (seconds: number) => {
      for (let second = 0; second < seconds; second += 1) {
        await act(async () => {
          jest.advanceTimersByTime(1000)
        })
      }
    }

    expect(screen.getByTestId('verify-resend-timer')).toHaveTextContent(`${WAIT} 01:00`)
    await passSeconds(59)
    expect(screen.queryByTestId('verify-resend-btn')).toBeNull()
    await passSeconds(1)
    await act(async () => {
      await fireEvent.press(screen.getByTestId('verify-resend-btn'))
    })

    expect(authApi.resendVerification).toHaveBeenCalledWith('old-token')
    expect(screen.getByTestId('verify-resend-timer')).toHaveTextContent(`${WAIT} 01:00`)
  })
})
