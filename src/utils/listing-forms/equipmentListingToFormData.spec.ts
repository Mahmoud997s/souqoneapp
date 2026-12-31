import { makeEquipmentDetail } from '../../__tests__/helpers/typedFixtures'
import { equipmentListingToFormData } from './equipmentListingToFormData'

describe('equipmentListingToFormData', () => {
  it('holds a published ad as the form writes it', () => {
    const form = equipmentListingToFormData(
      makeEquipmentDetail({
        make: 'XCMG',
        price: '18500',
        hoursUsed: 0,
        governorateRef: { id: 3, nameAr: 'مسقط' },
        wilayaRef: { id: 31, nameAr: 'السيب' },
        images: [{ id: 'a', url: 'https://files/a.jpg' }],
        version: 7,
      }),
    )

    expect(form).toMatchObject({
      make: 'XCMG',
      isOtherMake: true,
      price: '18500',
      hoursUsed: '0',
      governorateId: 3,
      wilayaId: 31,
      governorateName: 'مسقط',
      images: [{ uri: 'https://files/a.jpg' }],
      version: 7,
    })
  })

  it('keeps a listed maker chosen', () => {
    expect(equipmentListingToFormData(makeEquipmentDetail({ make: 'Volvo' })).isOtherMake).toBe(false)
  })

  it('locks the deal type of rented equipment only', () => {
    expect(equipmentListingToFormData(makeEquipmentDetail({ status: 'RENTED' })).isDealTypeLocked).toBe(true)
    expect(equipmentListingToFormData(makeEquipmentDetail()).isDealTypeLocked).toBe(false)
  })
})
