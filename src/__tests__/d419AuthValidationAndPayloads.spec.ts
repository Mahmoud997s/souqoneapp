import {
  buildAppleConsentRetryPayload,
  buildForgotPasswordEmail,
  buildLoginPayload,
  buildRegisterPayload,
  buildResetPasswordPayload,
  buildVerifyEmailCode,
  resolveSafeAuthErrorMessage,
} from '../features/auth/model/authPayloads'
import {
  getUtf8ByteLength,
  normalizeEmail,
  validateForgotPassword,
  validateLogin,
  validateOtp,
  validateRegister,
  validateResetPassword,
} from '../utils/authValidation'
import { normalizeDigits } from '../utils/digits'
import { AUTH_VALIDATION_MESSAGES } from '../constants/authMessages'
import {
  buildRegisterRoute,
  buildResetPasswordRoute,
  buildVerifyEmailRoute,
  resolvePostAuthTarget,
} from '../navigation/authRedirect'

describe('D-419 Addendum E & A1d: Pure Validators, Payload Parity Oracle, and Auth Redirect Helper', () => {
  describe('Table-driven validators (boundaries & formal Omani Arabic messages)', () => {
    const baseRegister = {
      displayName: 'سالم الحارثي',
      username: 'salem_99',
      email: 'salem@example.com',
      phone: '91234567',
      password: 'StrongPass1',
      confirmPassword: 'StrongPass1',
    }

    it.each([
      { label: 'empty name', patch: { displayName: '   ' }, field: 'displayName', expected: AUTH_VALIDATION_MESSAGES.nameEmpty },
      { label: '1-char name', patch: { displayName: 'س' }, field: 'displayName', expected: AUTH_VALIDATION_MESSAGES.nameTooShort },
      { label: '51-char name', patch: { displayName: 'أ'.repeat(51) }, field: 'displayName', expected: AUTH_VALIDATION_MESSAGES.nameTooLong },
      { label: 'name with <', patch: { displayName: 'سالم <أحمد' }, field: 'displayName', expected: AUTH_VALIDATION_MESSAGES.nameForbiddenChars },
      { label: 'name with >', patch: { displayName: 'سالم >أحمد' }, field: 'displayName', expected: AUTH_VALIDATION_MESSAGES.nameForbiddenChars },
      { label: 'empty username', patch: { username: '' }, field: 'username', expected: AUTH_VALIDATION_MESSAGES.usernameEmpty },
      { label: '2-char username', patch: { username: 'ab' }, field: 'username', expected: AUTH_VALIDATION_MESSAGES.usernameInvalid },
      { label: '31-char username', patch: { username: 'a'.repeat(31) }, field: 'username', expected: AUTH_VALIDATION_MESSAGES.usernameInvalid },
      { label: 'empty email', patch: { email: '' }, field: 'email', expected: AUTH_VALIDATION_MESSAGES.emailEmpty },
      { label: 'invalid email', patch: { email: 'not-an-email' }, field: 'email', expected: AUTH_VALIDATION_MESSAGES.emailInvalid },
      { label: 'empty phone', patch: { phone: '' }, field: 'phone', expected: AUTH_VALIDATION_MESSAGES.phoneEmpty },
      { label: '7-digit phone', patch: { phone: '9123456' }, field: 'phone', expected: AUTH_VALIDATION_MESSAGES.phoneInvalid },
      { label: '9-digit phone', patch: { phone: '912345678' }, field: 'phone', expected: AUTH_VALIDATION_MESSAGES.phoneInvalid },
      { label: 'phone starting with 8', patch: { phone: '81234567' }, field: 'phone', expected: AUTH_VALIDATION_MESSAGES.phoneInvalid },
      { label: 'empty password', patch: { password: '' }, field: 'password', expected: AUTH_VALIDATION_MESSAGES.passwordEmpty },
      { label: '7-char password', patch: { password: 'Abc1234' }, field: 'password', expected: AUTH_VALIDATION_MESSAGES.passwordTooShort },
      { label: 'missing uppercase', patch: { password: 'lowercase1' }, field: 'password', expected: AUTH_VALIDATION_MESSAGES.passwordPolicy },
      { label: 'missing digit', patch: { password: 'NoDigitsHere' }, field: 'password', expected: AUTH_VALIDATION_MESSAGES.passwordPolicy },
      { label: 'password > 72 UTF-8 bytes with Arabic letters', patch: { password: `A1${'م'.repeat(36)}` }, field: 'password', expected: AUTH_VALIDATION_MESSAGES.passwordTooLong },
      { label: 'empty confirmPassword', patch: { confirmPassword: '' }, field: 'confirmPassword', expected: AUTH_VALIDATION_MESSAGES.confirmEmpty },
      { label: 'mismatched confirmPassword', patch: { confirmPassword: 'OtherPass1' }, field: 'confirmPassword', expected: AUTH_VALIDATION_MESSAGES.passwordMismatch },
    ])('validateRegister rejects $label with exact message', ({ patch, field, expected }) => {
      const res = validateRegister({ ...baseRegister, ...patch })
      expect(res.isValid).toBe(false)
      expect(res.errors[field]).toBe(expected)
    })

    it.each([
      { label: '49-char name', patch: { displayName: 'أ'.repeat(49) } },
      { label: '50-char name boundary', patch: { displayName: 'أ'.repeat(50) } },
      { label: '3-char username boundary', patch: { username: 'abc' } },
      { label: '30-char username boundary', patch: { username: 'a'.repeat(30) } },
      { label: 'phone starting with 7', patch: { phone: '71234567' } },
      { label: 'phone starting with 9', patch: { phone: '91234567' } },
      { label: 'Arabic-Indic phone digits', patch: { phone: '٧١٢٣٤٥٦٧' } },
      { label: '8-char password boundary', patch: { password: 'Abcd1234', confirmPassword: 'Abcd1234' } },
      { label: 'exactly 72 UTF-8 bytes with Arabic letters (2 + 35*2 = 72)', patch: { password: `A1${'م'.repeat(35)}`, confirmPassword: `A1${'م'.repeat(35)}` } },
      { label: 'invisible Unicode Cf in email', patch: { email: '\u200Fsalem@example.com\u200B' } },
    ])('validateRegister accepts valid boundary: $label', ({ patch }) => {
      const res = validateRegister({ ...baseRegister, ...patch })
      expect(res.isValid).toBe(true)
      expect(res.errors).toEqual({})
    })

    it('locks the approved formal Omani Arabic validation strings verbatim (Addendum E4)', () => {
      expect(AUTH_VALIDATION_MESSAGES.emailEmpty).toBe('يرجى إدخال البريد الإلكتروني.')
      expect(AUTH_VALIDATION_MESSAGES.emailInvalid).toBe('البريد الإلكتروني غير صالح، يرجى التأكد من صحته.')
      expect(AUTH_VALIDATION_MESSAGES.forgotEmailEmpty).toBe('يرجى إدخال البريد الإلكتروني المسجّل.')
      expect(AUTH_VALIDATION_MESSAGES.passwordEmpty).toBe('يرجى إدخال كلمة المرور.')
      expect(AUTH_VALIDATION_MESSAGES.newPasswordEmpty).toBe('يرجى إدخال كلمة المرور الجديدة.')
      expect(AUTH_VALIDATION_MESSAGES.passwordTooShort).toBe('يجب ألا تقل كلمة المرور عن 8 أحرف.')
      expect(AUTH_VALIDATION_MESSAGES.passwordPolicy).toBe('يجب أن تحتوي كلمة المرور على حرف إنجليزي كبير (A-Z) ورقم واحد على الأقل.')
      expect(AUTH_VALIDATION_MESSAGES.passwordTooLong).toBe('كلمة المرور طويلة جداً.')
      expect(AUTH_VALIDATION_MESSAGES.confirmEmpty).toBe('يرجى تأكيد كلمة المرور.')
      expect(AUTH_VALIDATION_MESSAGES.passwordMismatch).toBe('كلمتا المرور غير متطابقتين.')
      expect(AUTH_VALIDATION_MESSAGES.nameEmpty).toBe('يرجى إدخال الاسم الكامل.')
      expect(AUTH_VALIDATION_MESSAGES.nameTooShort).toBe('يجب ألا يقل الاسم عن حرفين.')
      expect(AUTH_VALIDATION_MESSAGES.nameTooLong).toBe('يجب ألا يزيد الاسم عن 50 حرفاً.')
      expect(AUTH_VALIDATION_MESSAGES.nameForbiddenChars).toBe('الاسم لا يجوز أن يحتوي على الرمزين < أو >.')
      expect(AUTH_VALIDATION_MESSAGES.usernameEmpty).toBe('يرجى إدخال اسم المستخدم.')
      expect(AUTH_VALIDATION_MESSAGES.usernameInvalid).toBe('اسم المستخدم من 3 إلى 30 خانة، ويقبل الأحرف الإنجليزية الصغيرة والأرقام والرمزين _ و . فقط.')
      expect(AUTH_VALIDATION_MESSAGES.phoneEmpty).toBe('يرجى إدخال رقم الهاتف.')
      expect(AUTH_VALIDATION_MESSAGES.phoneInvalid).toBe('رقم الهاتف غير صحيح، يجب أن يتكون من 8 أرقام ويبدأ بالرقم 9 أو 7.')
      expect(AUTH_VALIDATION_MESSAGES.codeEmpty).toBe('يرجى إدخال رمز التحقق.')
      expect(AUTH_VALIDATION_MESSAGES.codeInvalid).toBe('رمز التحقق يتكون من 6 أرقام.')
      expect(AUTH_VALIDATION_MESSAGES.genericError).toBe('تعذّر إتمام العملية، يرجى المحاولة مرة أخرى.')
    })

    it('computes UTF-8 byte lengths accurately for ASCII, Arabic (2 bytes), and emoji (4 bytes)', () => {
      expect(getUtf8ByteLength('A1')).toBe(2)
      expect(getUtf8ByteLength(`A1${'م'.repeat(35)}`)).toBe(72)
      expect(getUtf8ByteLength(`A1${'م'.repeat(36)}`)).toBe(74)
      expect(getUtf8ByteLength('🚗')).toBe(4)
    })

    it('validates login, forgot, reset, and OTP with exact constants', () => {
      expect(validateLogin({ email: '', password: '' }).errors).toEqual({
        email: AUTH_VALIDATION_MESSAGES.emailEmpty,
        password: AUTH_VALIDATION_MESSAGES.passwordEmpty,
      })
      expect(validateForgotPassword('').errors.email).toBe(AUTH_VALIDATION_MESSAGES.forgotEmailEmpty)
      expect(
        validateResetPassword({ email: '', code: '123', password: `A1${'م'.repeat(36)}`, confirmPassword: '' }).errors
      ).toEqual({
        email: AUTH_VALIDATION_MESSAGES.emailEmpty,
        code: AUTH_VALIDATION_MESSAGES.codeInvalid,
        password: AUTH_VALIDATION_MESSAGES.passwordTooLong,
        confirm: AUTH_VALIDATION_MESSAGES.confirmEmpty,
      })
      expect(validateOtp('').errors.code).toBe(AUTH_VALIDATION_MESSAGES.codeEmpty)
      expect(validateOtp('١٢٣٤٥').errors.code).toBe(AUTH_VALIDATION_MESSAGES.codeInvalid)
      expect(validateOtp('١٢٣٤٥٦').isValid).toBe(true)
    })
  })

  describe('Payload parity oracle (byte-for-byte vs pre-redesign inline code, Addendum E2)', () => {
    it('buildLoginPayload matches old inline expression and keeps password untouched', () => {
      const raw = { email: '  \u200FUser.Name@Example.COM  ', password: '  Keep Spaces Pass1  ' }
      const oldOracle = { email: normalizeEmail(raw.email), password: raw.password }
      expect(buildLoginPayload(raw)).toEqual(oldOracle)
    })

    it('buildRegisterPayload matches old inline expression across messy inputs', () => {
      const raw = {
        displayName: '  سالم الحارثي  ',
        username: '  Salem_User.1  ',
        email: '\u200F  SALEM@Example.com ',
        phone: ' ٩١٢٣ ٤٥٦٧ ',
        govLabel: 'مسقط',
        wilayaLabel: 'السيب',
        governorateId: 1,
        wilayaId: 4,
        password: ' StrongPass1 ',
      }
      const oldOracle = {
        displayName: raw.displayName.trim(),
        username: raw.username.trim().toLowerCase(),
        email: normalizeEmail(raw.email),
        phone: `+968${normalizeDigits(raw.phone).trim().replace(/\D/g, '')}`,
        governorate: raw.govLabel || undefined,
        city: raw.wilayaLabel || undefined,
        governorateId: raw.governorateId ?? undefined,
        wilayaId: raw.wilayaId ?? undefined,
        country: 'OM',
        password: raw.password,
        acceptTerms: true,
        ageConfirmed: true,
      }
      expect(buildRegisterPayload(raw)).toEqual(oldOracle)
    })

    it('buildForgotPasswordEmail, buildResetPasswordPayload, buildVerifyEmailCode, and Apple consent retry match old expressions', () => {
      expect(buildForgotPasswordEmail(' \u200BTEST@Domain.OM ')).toBe('test@domain.om')
      expect(
        buildResetPasswordPayload({
          email: ' USER@OM.COM ',
          code: ' ١٢٣٤٥٦ ',
          password: '  NewPass1 ',
        })
      ).toEqual({
        email: 'user@om.com',
        code: '123456',
        newPassword: '  NewPass1 ',
      })
      expect(buildVerifyEmailCode(['4', '8', '1', '2', '9', '0'])).toBe('481290')
      expect(
        buildAppleConsentRetryPayload({
          identityToken: 'tok',
          nonce: 'n-1',
        })
      ).toEqual({
        identityToken: 'tok',
        nonce: 'n-1',
        acceptTerms: true,
        ageConfirmed: true,
      })
    })

    it('resolveSafeAuthErrorMessage keeps Arabic server text and masks raw English/network errors', () => {
      expect(
        resolveSafeAuthErrorMessage({
          response: { data: { message: 'البريد الإلكتروني مستخدم مسبقاً' } },
        })
      ).toBe('البريد الإلكتروني مستخدم مسبقاً')
      expect(
        resolveSafeAuthErrorMessage({
          message: 'Network Error',
        })
      ).toBe(AUTH_VALIDATION_MESSAGES.genericError)
    })
  })

  describe('Auth redirect helper branch table (Addendum A1d)', () => {
    it.each([
      {
        email: 'user+1@example.com',
        redirect: undefined,
        expected: '/(auth)/verify-email?email=user%2B1%40example.com',
      },
      {
        email: 'user@example.com',
        redirect: '/cars/new',
        expected: '/(auth)/verify-email?email=user%40example.com&redirect=%2Fcars%2Fnew',
      },
    ])('buildVerifyEmailRoute($email, $redirect)', ({ email, redirect, expected }) => {
      expect(buildVerifyEmailRoute(email, redirect)).toBe(expected)
    })

    it('buildRegisterRoute, buildResetPasswordRoute, and resolvePostAuthTarget match existing behavior', () => {
      expect(buildRegisterRoute(undefined)).toBe('/(auth)/register')
      expect(buildRegisterRoute('/cars/42')).toBe('/(auth)/register?redirect=%2Fcars%2F42')
      expect(buildResetPasswordRoute('a@b.com')).toEqual({
        pathname: '/(auth)/reset-password',
        params: { email: 'a@b.com' },
      })
      expect(resolvePostAuthTarget('/cars/42')).toBe('/cars/42')
      expect(resolvePostAuthTarget('https://evil.com')).toBe('/(tabs)')
      expect(resolvePostAuthTarget(undefined)).toBe('/(tabs)')
    })
  })
})
