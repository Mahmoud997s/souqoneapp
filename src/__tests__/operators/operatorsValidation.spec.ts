import { mapOperatorBackendErrors } from '../../features/listing-form/sections/operators/backendErrors'
import {
  requestPermission,
  operatorCertPermissionAdapter,
  operatorAvatarPermissionAdapter,
} from '../../utils/requestPermission'
import { toastService } from '../../store/toastStore'
import * as ImagePicker from 'expo-image-picker'
import { Linking } from 'react-native'

const refused = (...fields: string[]) => ({
  fieldErrors: fields.map((field) => ({ field, code: 'INVALID_FORMAT', message: `${field} مرفوض` })),
})

describe('Operators server errors & permission adapters (D-281)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('mapOperatorBackendErrors', () => {
    it.each([
      [1, ['title', 'operatorType', 'description']],
      [2, ['equipmentTypes', 'certifications']],
      [3, ['dailyRate', 'governorateId', 'wilayaId']],
    ])('puts the server errors under their fields and goes to step %i', (step, fields) => {
      const mapped = mapOperatorBackendErrors(refused(...fields))

      expect(mapped.firstInvalidStep).toBe(step)
      expect(mapped.fieldErrors).toEqual(Object.fromEntries(fields.map((field) => [field, `${field} مرفوض`])))
    })

    it('reads validation sentences and Arabic messages that name no field', () => {
      const mapped = mapOperatorBackendErrors({
        message: ['title must be longer than 5 characters', 'يرجى تحديد المحافظة بشكل صحيح'],
      })

      expect(mapped.firstInvalidStep).toBe(1)
      expect(mapped.fieldErrors).toEqual({ title: 'المسمى المهني غير صالح', governorateId: 'يرجى تحديد المحافظة بشكل صحيح' })
    })

    it('names no field for an empty or unrelated answer', () => {
      for (const answer of [null, {}, { message: 'Internal Server Error' }]) {
        expect(mapOperatorBackendErrors(answer)).toEqual({ fieldErrors: {}, firstInvalidStep: null })
      }
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 2. Permissions & Upload Adapters (P2 / S4)
  // ──────────────────────────────────────────────────────────────────────────
  describe('requestPermission with Operator Adapters', () => {
    it('redirects to phone settings via dialogService.confirm when permission is denied and blocked', async () => {
      jest.spyOn(ImagePicker, 'requestMediaLibraryPermissionsAsync').mockResolvedValue({
        status: ImagePicker.PermissionStatus.DENIED,
        granted: false,
        canAskAgain: false,
        expires: 'never',
      })
      const confirmSpy = jest.spyOn(toastService, 'confirm').mockImplementation(({ onConfirm }) => {
        onConfirm?.()
      })
      const openSettingsSpy = jest.spyOn(Linking, 'openSettings').mockResolvedValue()

      const res = await requestPermission(operatorCertPermissionAdapter)
      expect(res.status).toBe('denied-blocked')
      expect(confirmSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'إذن الوصول مطلوب',
          message: expect.stringContaining('من إعدادات الهاتف'),
          confirmLabel: 'فتح الإعدادات',
          cancelLabel: 'إلغاء',
          onConfirm: expect.any(Function),
        })
      )
      expect(openSettingsSpy).toHaveBeenCalled()
    })

    it('returns granted status when user allows media library access', async () => {
      jest.spyOn(ImagePicker, 'requestMediaLibraryPermissionsAsync').mockResolvedValue({
        status: ImagePicker.PermissionStatus.GRANTED,
        granted: true,
        canAskAgain: true,
        expires: 'never',
      })

      const res = await requestPermission(operatorAvatarPermissionAdapter)
      expect(res.status).toBe('granted')
      expect(res.granted).toBe(true)
    })
  })
})
