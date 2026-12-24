import type { CarDetailApi } from '../../../types/carDetailApi.types'

export const SELLER_ID = 'seller-7'

/** A rental car as the server sends one, with the fields the page reads. */
export function carRow(overrides: Partial<CarDetailApi> = {}): CarDetailApi {
  return {
    id: 'car-1',
    version: 2,
    status: 'ACTIVE',
    title: 'تويوتا لاندكروزر 2024',
    description: 'سيارة نظيفة من مالك واحد.',
    make: 'Toyota',
    model: 'Land Cruiser',
    year: 2024,
    mileage: 48000,
    fuelType: 'PETROL',
    transmission: 'AUTOMATIC',
    condition: 'USED',
    dealType: 'RENTAL',
    dailyPrice: '45',
    monthlyPrice: '1100',
    currency: 'OMR',
    isPriceNegotiable: true,
    features: ['lfFeatureGPS'],
    images: [{ id: 'img-1', url: 'https://img.example/1.jpg', order: 0, isPrimary: true }],
    governorate: 'مسقط',
    city: 'الخوير',
    latitude: 23.59,
    longitude: 58.41,
    viewCount: 342,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sellerId: SELLER_ID,
    seller: { id: SELLER_ID, username: 'abdullah', displayName: 'عبدالله المقبالي', isVerified: true, createdAt: '2024-01-10T00:00:00.000Z' },
    whatsappEnabled: true,
    ...overrides,
  } as CarDetailApi
}
