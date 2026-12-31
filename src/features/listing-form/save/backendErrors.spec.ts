import { createBackendErrorMapper } from './backendErrors'

const map = createBackendErrorMapper({
  steps: { title: 1, contractType: 4, price: 4, dailyPrice: 4 },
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

  it('says nothing under a field the section does not have', () => {
    expect(map({ message: 'يرجى اختيار المحافظة' })).toEqual({ fieldErrors: {}, firstInvalidStep: null })
  })
})
