import { classifyOwnerStatusError, getOwnerStatusErrorMessage, showOwnerStatusError } from '../ownerStatusErrors'
import { toastService } from '../../../store/toastStore'
import { promptProfilePhoneRequired } from '../../profilePhoneGuard'

jest.mock('../../../store/toastStore', () => ({
  toastService: { show: jest.fn(), confirm: jest.fn() },
}))
jest.mock('../../profilePhoneGuard', () => ({
  ...jest.requireActual('../../profilePhoneGuard'),
  promptProfilePhoneRequired: jest.fn(),
}))

function apiError(status: number, data: Record<string, unknown> = {}) {
  return { isAxiosError: true, response: { status, data } }
}

describe('owner status errors: one reading of the server answer for every section', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['a stale version (409)', apiError(409), 'staleVersion', 'تم تعديل الإعلان من جهاز آخر، يرجى التحديث والمحاولة مجدداً'],
    [
      'a move the policy refuses (400 INVALID_STATUS_TRANSITION)',
      apiError(400, { code: 'INVALID_STATUS_TRANSITION', message: 'لا يمكنك تغيير حالة الإعلان من SOLD إلى ACTIVE' }),
      'invalidTransition',
      'لا يمكن تغيير حالة الإعلان من حالته الحالية إلى الحالة المطلوبة.',
    ],
    [
      'a restore without photos (images REQUIRED)',
      apiError(400, { fieldErrors: [{ field: 'images', code: 'REQUIRED' }] }),
      'imagesRequired',
      'أضف صورة واحدة على الأقل قبل نشر الإعلان',
    ],
    [
      'a missing profile phone',
      apiError(400, { code: 'PROFILE_PHONE_REQUIRED' }),
      'phoneRequired',
      'يجب إضافة رقم هاتفك في الملف الشخصي قبل تفعيل الإعلان.',
    ],
    ['a banned account', apiError(403, { message: { code: 'ACCOUNT_BANNED' } }), 'accountBanned', 'حسابك محظور ولا يمكنك تنفيذ هذا الإجراء.'],
    ['a suspended account', apiError(403, { code: 'ACCOUNT_SUSPENDED' }), 'accountSuspended', 'حسابك موقوف مؤقتاً ولا يمكنك تنفيذ هذا الإجراء.'],
    ['the daily publish limit (429)', apiError(429, { window: 'DAILY' }), 'rateLimited', 'وصلت للحد اليومي للنشر، جرّب غداً.'],
    ['no network', { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' }, 'offline', 'تعذر الاتصال بالإنترنت. يرجى التحقق من اتصالك والمحاولة مجدداً.'],
    ['a timeout', { isAxiosError: true, code: 'ECONNABORTED', message: 'timeout' }, 'timeout', 'انتهت مهلة الاتصال بالخادم. يرجى إعادة المحاولة.'],
    ['anything else', new Error('boom'), 'other', 'تعذّر تنفيذ الإجراء. حاول مرة أخرى.'],
  ])('%s', (_name, err, kind, message) => {
    expect(classifyOwnerStatusError(err)).toBe(kind)
    expect(getOwnerStatusErrorMessage(err)).toBe(message)
  })

  it('a 403 is no longer read as "already sold": cars now answer 400 like every section', () => {
    expect(getOwnerStatusErrorMessage(apiError(403, {}))).not.toContain('تم بيعه')
  })

  it('a restore without photos asks to open the edit flow on the photos step', () => {
    const onAddImages = jest.fn()
    showOwnerStatusError(apiError(400, { fieldErrors: [{ field: 'images', code: 'REQUIRED' }] }), { onAddImages })

    const prompt = jest.mocked(toastService.confirm).mock.calls[0][0]
    expect(prompt).toEqual(expect.objectContaining({ title: 'لا يمكن نشر الإعلان', confirmLabel: 'تعديل الإعلان' }))
    prompt.onConfirm?.()
    expect(onAddImages).toHaveBeenCalledTimes(1)
    expect(toastService.show).not.toHaveBeenCalled()
  })

  it('a missing phone opens the profile phone prompt instead of a toast', () => {
    showOwnerStatusError(apiError(400, { code: 'PROFILE_PHONE_REQUIRED' }), { onAddImages: jest.fn() })
    expect(promptProfilePhoneRequired).toHaveBeenCalledTimes(1)
    expect(toastService.show).not.toHaveBeenCalled()
  })

  it('a stale version reloads the listing and tells the owner why', () => {
    const onStaleVersion = jest.fn()
    showOwnerStatusError(apiError(409), { onAddImages: jest.fn(), onStaleVersion })
    expect(onStaleVersion).toHaveBeenCalledTimes(1)
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'error',
      title: 'تم تعديل الإعلان من جهاز آخر، يرجى التحديث والمحاولة مجدداً',
    })
  })
})
