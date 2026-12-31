import { createBackendErrorMapper } from './backendErrors'

const map = createBackendErrorMapper({
  steps: { title: 1, contractType: 4, contractClient: 4, price: 4, dailyPrice: 4 },
  fallbacks: {},
  patterns: [
    [/السعر اليومي/, 'dailyPrice'],
    [/العقد/, 'contractType'],
  ],
})

describe('reading a server message that names no field', () => {
  it('tries a section’s own words before the general ones inside them', () => {
    expect(map({ message: 'السعر اليومي غير صالح' }).fieldErrors).toEqual({ dailyPrice: 'السعر اليومي غير صالح' })
    expect(map({ message: 'السعر غير صالح' }).fieldErrors).toEqual({ price: 'السعر غير صالح' })
  })

  it('puts a sentence under the field it was written for, and under no other', () => {
    const body = {
      message: 'جهة العقد مطلوبة',
      messageField: 'contractClient',
      fieldErrors: [{ field: 'contractClient', code: 'REQUIRED' }],
    }

    expect(map(body).fieldErrors).toEqual({ contractClient: 'جهة العقد مطلوبة' })
  })

  it('keeps the field’s own words when the sentence was not written for it', () => {
    const body = { message: 'البيانات المدخلة غير صحيحة', fieldErrors: [{ field: 'contractClient', code: 'INVALID_FORMAT' }] }

    expect(map(body).fieldErrors).toEqual({ contractClient: 'قيمة غير صالحة' })
  })

  it('says nothing under a field the section does not have', () => {
    expect(map({ message: 'يرجى اختيار المحافظة' })).toEqual({ fieldErrors: {}, firstInvalidStep: null })
  })
})
