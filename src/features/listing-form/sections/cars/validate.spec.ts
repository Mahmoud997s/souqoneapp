import type { CarFormData } from '../../../../types/carForm.types'
import { CAR_FORM } from './definition'
import { validateStep, validateAllSteps } from '../../validateStep'

const sale: Partial<CarFormData> = {
  title: 'تويوتا كامري 2020',
  description: 'وصف كامل للإعلان المعروض',
  dealType: 'SALE',
  year: '2020',
  brandId: 'brand-1',
  carModelId: 'model-1',
  condition: 'USED',
  mileage: '60000',
  fuelType: 'PETROL',
  bodyType: 'SEDAN',
  driveType: 'FWD',
  transmission: 'AUTOMATIC',
  exteriorColor: 'أبيض',
  price: '4500',
  images: [{ uri: 'file://1.jpg' }],
  governorateId: 1,
  wilayaId: 2,
}

const errorsAt = (step: number, change: Partial<CarFormData>) => validateStep(CAR_FORM, step, { ...sale, ...change }).errors

describe('car form validation', () => {
  it('accepts a complete ad whose photos are not uploaded yet', () => {
    expect(validateAllSteps(CAR_FORM, sale as CarFormData)).toEqual({ isValid: true, invalidStep: null, errors: {} })
  })

  it('reports each error at the step that asks for the field', () => {
    expect(errorsAt(1, { title: 'سيار', year: '1800' })).toEqual({ title: 'يجب أن يكون العنوان 5 أحرف على الأقل' })
    expect(errorsAt(1, { description: 'و'.repeat(2001) })).toEqual({ description: 'يجب ألا يتجاوز الوصف 2000 حرف' })
    expect(errorsAt(2, { images: Array.from({ length: 21 }, () => ({ uri: 'file:///a.jpg' })) })).toEqual({ images: 'لا يمكن تجاوز 20 صورة' })
  })

  it('tells a missing sale price from a missing wanted budget', () => {
    expect(errorsAt(4, { price: '' }).price).toBe('سعر البيع مطلوب ويجب أن يكون أكبر من صفر')
    expect(errorsAt(4, { dealType: 'WANTED', price: '', isPriceNegotiable: false }).price).toBe(
      'يجب إدخال الميزانية المقترحة أو تحديد خيار "قابل للتفاوض"',
    )
  })

  it('does not hold a sale to what was typed in the rental fields', () => {
    expect(validateStep(CAR_FORM, 4, { ...sale, minRentalDays: '0', depositAmount: 'x' }).isValid).toBe(true)
    expect(errorsAt(4, { dealType: 'RENTAL', dailyPrice: '20', minRentalDays: '0' })).toEqual({
      minRentalDays: 'أقل مدة للإيجار غير صالحة',
    })
  })

  it('rejects a number the server would reject for not being whole', () => {
    expect(errorsAt(3, { mileage: '12.5' })).toEqual({ mileage: 'يرجى إدخال الممشى كأرقام صحيحة' })
  })
})
