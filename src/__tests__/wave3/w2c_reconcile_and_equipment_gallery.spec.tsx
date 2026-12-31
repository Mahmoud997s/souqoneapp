import { mapEquipmentDetail } from '../../features/listing-detail/data/mappers/mapEquipmentDetail'
import {
  extractImageUrlsFromServiceFormData,
  buildServiceListingPayload,
} from '../../utils/services/serviceWizardSubmitHelpers'
import { defaultServiceFormData } from '../../store/serviceWizardStore'
import type { EquipmentDetailApi, EquipmentDetailApiImage } from '../../types/equipmentDetailApi.types'

describe('D-330 Commit 2: services photo order & equipment gallery order', () => {
  describe('Order preservation of a services edit', () => {
    it('services preserves [primaryUrl, secondExistingUrl, newUrl] in payload.images sent to PATCH /services/:id', () => {
      const reorderedExisting = [
        { id: 'srv-2', url: 'https://cdn.example.com/primary.jpg' },
        { id: 'srv-1', url: 'https://cdn.example.com/second.jpg' },
      ]
      const existingUrls = extractImageUrlsFromServiceFormData(reorderedExisting)
      const finalImageUrls = [...existingUrls, 'https://cdn.example.com/new.jpg']

      const payload = buildServiceListingPayload(
        {
          ...defaultServiceFormData,
          editMode: true,
          editListingId: 'srv-listing-1',
          serviceType: 'MAINTENANCE',
          title: 'صيانة متكاملة',
          description: 'وصف الخدمة للتعديل',
          existingImages: reorderedExisting,
        },
        finalImageUrls
      )

      expect(payload.images).toEqual([
        'https://cdn.example.com/primary.jpg',
        'https://cdn.example.com/second.jpg',
        'https://cdn.example.com/new.jpg',
      ])
    })
  })

  it('sorts equipment images with isPrimary first, then sortOrder/order ascending (no as any on images)', () => {
    const images: EquipmentDetailApiImage[] = [
      { id: '3', url: 'https://cdn.example.com/3.jpg', isPrimary: false, sortOrder: 2 },
      { id: '1', url: 'https://cdn.example.com/1.jpg', isPrimary: false, sortOrder: 0 },
      { id: '2', url: 'https://cdn.example.com/2.jpg', isPrimary: true, sortOrder: 5 },
    ]
    const rawEquipment: EquipmentDetailApi = {
      id: 'eq-1',
      title: 'حفار كاتربيلر',
      slug: 'cat-excavator',
      equipmentType: 'EXCAVATOR',
      dealType: 'SALE',
      features: [],
      status: 'ACTIVE',
      userId: 'user-1',
      user: {
        id: 'user-1',
        username: 'seller',
        createdAt: '2026-11-15T00:00:00Z',
      },
      version: 1,
      createdAt: '2026-11-15T00:00:00Z',
      updatedAt: '2026-11-15T00:00:00Z',
      images,
    }

    const vm = mapEquipmentDetail(rawEquipment)

    expect(vm.images.map((i) => i.id)).toEqual(['2', '1', '3'])
    expect(vm.images[0].isPrimary).toBe(true)
  })
})
