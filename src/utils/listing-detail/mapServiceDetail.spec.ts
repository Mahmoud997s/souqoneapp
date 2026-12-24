import { mapServiceDetailViewModel } from './mapServiceDetail'
import type { ServiceDetailResponse } from '../../types/serviceDetailResponse.types'

const sampleSellerUser = {
  id: 'seller-500',
  username: 'alofuq_om',
  displayName: 'كراج الأفق',
  avatarUrl: 'https://img.example.com/avatar.jpg',
  isVerified: true,
  governorate: 'مسقط',
  createdAt: '2024-03-01T00:00:00.000Z',
}

describe('mapServiceDetailViewModel', () => {
  const sampleService: ServiceDetailResponse = {
    id: 'srv-100',
    title: 'مركز الأفق لصيانة وتعديل المحركات',
    slug: 'al-ofuq-service',
    description: 'نقدم خدمات صيانة السيارات.',
    serviceType: 'MAINTENANCE',
    providerType: 'WORKSHOP',
    providerName: 'كراج الأفق المتطور',
    specializations: ['تغيير زيت وفلاتر', 'ميكانيكا عامة', 'إصلاح تكييف'],
    isHomeService: true,
    priceFrom: '15',
    priceTo: '45',
    currency: 'OMR',
    workingHoursOpen: '08:00',
    workingHoursClose: '21:00',
    workingDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    address: 'شارع المعارض، بجانب محطة شل',
    latitude: 23.6143,
    longitude: 58.5453,
    contactPhone: null,
    whatsapp: null,
    whatsappEnabled: true,
    website: 'https://al-ofuq-garage.om',
    status: 'ACTIVE',
    hiddenByOwnerStatus: false,
    viewCount: 24,
    userId: sampleSellerUser.id,
    version: 1,
    deletedAt: null,
    updatedAt: '2026-10-15T10:00:00.000Z',
    governorateId: 1,
    governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat', isActive: true },
    wilayaId: 16,
    wilayaRef: {
      id: 16,
      nameAr: 'السيب',
      nameEn: 'Seeb',
      isActive: true,
      governorateId: 1,
    },
    images: [
      {
        id: 'img-1',
        url: 'https://img.example.com/s1.jpg',
        isPrimary: true,
        order: 0,
        carServiceId: 'srv-100',
        createdAt: '2026-10-15T10:00:00.000Z',
      },
      {
        id: 'img-2',
        url: 'https://img.example.com/s2.jpg',
        isPrimary: false,
        order: 1,
        carServiceId: 'srv-100',
        createdAt: '2026-10-15T10:00:00.000Z',
      },
    ],
    createdAt: '2026-10-15T10:00:00.000Z',
    user: sampleSellerUser,
  }

  it('maps a Prisma-shaped service detail response', () => {
    const vm = mapServiceDetailViewModel(sampleService)

    expect(vm.id).toBe('srv-100')
    expect(vm.title).toBe('مركز الأفق لصيانة وتعديل المحركات')
    expect(vm.serviceTypeLabel).toBe('صيانة وميكانيكا')
    expect(vm.providerTypeLabel).toBe('ورشة / كراج')
    expect(vm.providerName).toBe('كراج الأفق المتطور')
    expect(vm.isHomeService).toBe(true)

    // Specializations
    expect(vm.specializations).toEqual([
      'تغيير زيت وفلاتر',
      'ميكانيكا عامة',
      'إصلاح تكييف',
    ])

    expect(vm.price).toEqual({
      text: 'من 15 إلى 45 ر.ع',
      caption: 'نطاق السعر',
      range: { from: '15', to: '45', unit: 'ر.ع' },
      isNegotiable: false,
    })
    expect(vm.workingHours).toEqual({
      days: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'],
      open: '08:00',
      close: '21:00',
    })

    // Location & Website
    expect(vm.location.fullLocationText).toBe('مسقط، السيب')
    expect(vm.location.address).toBe('شارع المعارض، بجانب محطة شل')
    expect(vm.location.hasCoordinates).toBe(true)
    expect(vm.website).toEqual({
      url: 'https://al-ofuq-garage.om',
      displayUrl: 'al-ofuq-garage.om',
    })

    // Seller
    expect(vm.seller.id).toBe('seller-500')
    expect(vm.seller.name).toBe('كراج الأفق')
    expect(vm.seller.isVerified).toBe(true)
    expect(vm.seller.memberSinceLabel).toBe('عضو منذ مارس 2024')

    // Images
    expect(vm.images.map(({ url, isPrimary }) => [url, isPrimary])).toEqual([
      ['https://img.example.com/s1.jpg', true],
      ['https://img.example.com/s2.jpg', false],
    ])
    expect(vm.whatsappEnabled).toBe(true)
  })

  it('handles sparse/empty service object with safe fallbacks', () => {
    const minimal: ServiceDetailResponse = {
      id: 'srv-min',
      title: '',
      serviceType: 'UNKNOWN_TYPE',
      description: '',
      governorateRef: null,
      wilayaRef: null,
      images: [],
      createdAt: 'invalid-date',
    }

    const vm = mapServiceDetailViewModel(minimal)

    expect(vm.id).toBe('srv-min')
    expect(vm.title).toBe('خدمة سيارات')
    expect(vm.serviceTypeLabel).toBe('UNKNOWN_TYPE')
    expect(vm.providerName).toBeUndefined()
    expect(vm.isHomeService).toBe(false)
    expect(vm.specializations).toEqual([])
    expect(vm.price.text).toBe('تواصل للسعر')
    expect(vm.workingHours).toEqual({ days: [], open: null, close: null })
    expect(vm.location.fullLocationText).toBe('سلطنة عُمان')
    expect(vm.location.hasCoordinates).toBe(false)
    expect(vm.website).toBeUndefined()
    expect(vm.seller.name).toBe('مقدم الخدمة')
    expect(vm.seller.memberSinceLabel).toBe('عضو في سوق ون')
    expect(vm.images).toEqual([])
  })

  it('maps single starting price correctly', () => {
    const service: ServiceDetailResponse = {
      ...sampleService,
      priceFrom: 25,
      priceTo: undefined,
    }

    const vm = mapServiceDetailViewModel(service)
    expect(vm.price).toEqual({ text: 'من 25 ر.ع', caption: 'السعر يبدأ من', isNegotiable: false })
  })
})
