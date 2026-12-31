import React from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react-native'
import { authApi } from '../../../api/auth'
import { AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { refusedFields } from '../model/authErrors'
import { LoginPage } from '../pages/LoginPage'
import { RegisterPage } from '../pages/RegisterPage'

jest.mock('expo-router', () => require('../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock())
jest.mock('../../../api/auth', () => ({ authApi: { login: jest.fn(), register: jest.fn() } }))
jest.mock('../../../services/googleAuth', () => ({ configureGoogleSignIn: jest.fn(), isGoogleSignInAvailable: () => false }))
jest.mock('../../../services/appleAuth', () => ({ isAppleAuthAvailable: jest.fn().mockResolvedValue(false) }))

const refusal = (status: number, data: object) => ({ response: { status, data } })

afterEach(async () => {
  await cleanup()
})

describe('the fields a refusal names', () => {
  const own = { email: 'own email', password: 'own password' }

  it('puts a sentence under the field it was written for', () => {
    const err = refusal(400, {
      message: 'البريد الإلكتروني مستخدم بالفعل',
      messageField: 'email',
      fieldErrors: [{ field: 'email', code: 'TAKEN' }],
    })
    expect(refusedFields(err, own)).toEqual({ email: 'البريد الإلكتروني مستخدم بالفعل' })
  })

  it('says its own words when a validation reply lists several fields', () => {
    const err = refusal(400, {
      message: ['رسالة أولى', 'رسالة ثانية'],
      fieldErrors: [{ field: 'email', code: 'INVALID_FORMAT' }, { field: 'password', code: 'TOO_SHORT' }],
    })
    expect(refusedFields(err, own)).toEqual({ email: 'own email', password: 'own password' })
  })

  it('keeps its own words when the sentence was not written for the field', () => {
    const err = refusal(400, { message: 'البيانات المدخلة غير صحيحة', fieldErrors: [{ field: 'email', code: 'INVALID_FORMAT' }] })
    expect(refusedFields(err, own)).toEqual({ email: 'own email' })
  })

  it.each([
    ['names no field', refusal(401, { code: 'INVALID_CREDENTIALS', message: 'بيانات الدخول غير صحيحة' })],
    ['names a field the form lacks', refusal(400, { fieldErrors: [{ field: 'country', code: 'INVALID_CHOICE' }] })],
    ['is not a server reply', new Error('Network Error')],
  ])('gives nothing when the refusal %s', (_case, err) => {
    expect(refusedFields(err, own)).toEqual({})
  })
})

describe('a refusal on the sign-in form', () => {
  it('stands over the form when it is about the whole sign-in, though its words name the password', async () => {
    ;(authApi.login as jest.Mock).mockRejectedValueOnce(
      refusal(401, { code: 'INVALID_CREDENTIALS', message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' }),
    )
    const screen = await render(<LoginPage />)
    await fireEvent.changeText(screen.getByTestId('login-email-input'), 'someone@example.test')
    await fireEvent.changeText(screen.getByTestId('login-password-input'), 'Passw0rd1')
    await fireEvent.press(screen.getByTestId('login-submit-btn'))

    expect((await screen.findByTestId('login-general-error')).props.children).toBe(
      'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    )
    expect(screen.queryByTestId('login-email-input-error')).toBeNull()
    expect(screen.queryByTestId('login-password-input-error')).toBeNull()
  })
})

describe('a refusal on the sign-up form', () => {
  async function submitFilledForm() {
    const screen = await render(<RegisterPage />)
    const type = (id: string, value: string) => fireEvent.changeText(screen.getByTestId(id), value)
    await type('register-name-input', 'أحمد بن سالم')
    await type('register-username-input', 'ahmed_s')
    await type('register-email-input', 'ahmed@example.test')
    await type('register-phone-input', '91234567')
    await type('register-password-input', 'Passw0rd1')
    await type('register-confirm-input', 'Passw0rd1')
    await fireEvent.press(screen.getByTestId('register-age-checkbox'))
    await fireEvent.press(screen.getByTestId('register-terms-checkbox'))
    await fireEvent.press(screen.getByTestId('register-submit-btn'))
    return screen
  }

  it.each([
    ['email', 'register-email-input', 'البريد الإلكتروني مستخدم بالفعل'],
    ['username', 'register-username-input', 'اسم المستخدم مستخدم بالفعل'],
  ])('puts a taken %s under its own field', async (field, input, message) => {
    ;(authApi.register as jest.Mock).mockRejectedValueOnce(
      refusal(400, { message, messageField: field, fieldErrors: [{ field, code: 'TAKEN' }] }),
    )
    const screen = await submitFilledForm()

    expect((await screen.findByTestId(`${input}-error`)).props.children).toBe(message)
    expect(screen.queryByTestId('register-general-error')).toBeNull()
  })

  it('stands over the form when no field is named', async () => {
    ;(authApi.register as jest.Mock).mockRejectedValueOnce(refusal(500, {}))
    const screen = await submitFilledForm()

    expect((await screen.findByTestId('register-general-error')).props.children).toBe(MESSAGES.genericError)
  })
})
