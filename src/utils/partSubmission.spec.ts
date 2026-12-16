import { PartFormData, defaultPartFormData } from '../store/partWizardStore'
import { buildPartListingPayload } from './parts/partWizardSubmitHelpers'

describe('buildPartListingPayload', () => {
  it('correctly constructs CreatePartDto payload with numbers and trims strings', () => {
    const formData: PartFormData = {
      ...defaultPartFormData,
      dealType: 'WANTED',
      title: '  محرك لكزس 430  ',
      description: '  محرك نظيف وارد اليابان  ',
      partCategory: 'ENGINE',
      condition: 'USED',
      partNumber: '  12345-67890  ',
      compatibleMakes: ['lexus', 'toyota'],
      compatibleModels: ['LS430', 'GS430'],
      yearFrom: 2001,
      yearTo: 2006,
      isOriginal: true,
      price: 350,
      isPriceNegotiable: true,
      governorateId: 1,
      wilayaId: 10,
      latitude: 23.588,
      longitude: 58.3829,
      whatsappEnabled: true,
      hasWarranty: true,
      warrantyDuration: 'THREE_MONTHS',
      quantity: 'ONE',
      compatibleVehicleTypes: ['CAR'],
      editMode: false,
    }

    const images = ['https://cdn.example.com/p1.jpg', 'https://cdn.example.com/p2.jpg']
    const payload = buildPartListingPayload(formData, images)
    expect(payload.dealType).toBe('WANTED')

    expect(payload.title).toBe('محرك لكزس 430')
    expect(payload.description).toBe('محرك نظيف وارد اليابان')
    expect(payload.partNumber).toBe('12345-67890')
    expect(payload.partCategory).toBe('ENGINE')
    expect(payload.condition).toBe('USED')
    expect(payload.price).toBe(350)
    expect(payload.governorateId).toBe(1)
    expect(payload.wilayaId).toBe(10)
    expect(payload.whatsappEnabled).toBe(true)
    expect(payload.hasWarranty).toBe(true)
    expect(payload.warrantyDuration).toBe('THREE_MONTHS')
    expect(payload.compatibleVehicleTypes).toEqual(['CAR'])
    expect(payload.images).toEqual(images)
  })

  it('omits images in edit mode payload', () => {
    const formData: PartFormData = {
      ...defaultPartFormData,
      title: 'قطعة للتعديل',
      partCategory: 'BRAKES',
      condition: 'NEW',
      price: 50,
      editMode: true,
      editListingId: 'part-999',
    }

    const payload = buildPartListingPayload(formData, ['https://cdn.example.com/p1.jpg'])
    expect(payload.images).toBeUndefined()
  })

  it('omits warrantyDuration when hasWarranty is false', () => {
    const formData: PartFormData = {
      ...defaultPartFormData,
      title: 'قطعة بدون ضمان',
      partCategory: 'TIRES',
      condition: 'USED',
      price: 25,
      hasWarranty: false,
      warrantyDuration: 'ONE_MONTH', // should be ignored
    }

    const payload = buildPartListingPayload(formData)
    expect(payload.warrantyDuration).toBeUndefined()
    expect(payload.hasWarranty).toBe(false)
  })

  it('omits empty arrays and optional empty strings as undefined', () => {
    const formData: PartFormData = {
      ...defaultPartFormData,
      title: 'قطعة',
      partCategory: 'OTHER',
      condition: 'REFURBISHED',
      partNumber: '',
      compatibleMakes: [],
      compatibleModels: [],
      compatibleVehicleTypes: [],
      whatsappEnabled: false,
    }

    const payload = buildPartListingPayload(formData)
    expect(payload.partNumber).toBeUndefined()
    expect(payload.compatibleMakes).toBeUndefined()
    expect(payload.compatibleModels).toBeUndefined()
    expect(payload.compatibleVehicleTypes).toBeUndefined()
    expect(payload.whatsappEnabled).toBe(false)
  })
})
