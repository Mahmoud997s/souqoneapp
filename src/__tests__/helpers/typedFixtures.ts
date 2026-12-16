import { AxiosHeaders, type AxiosResponse } from 'axios'
import type { User } from '../../types/auth.types'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import type { CarDetailApi } from '../../types/carDetailApi.types'
import type { BusDetailApi } from '../../types/busDetailApi.types'
import type { EquipmentDetailApi } from '../../types/equipmentDetailApi.types'

export function axiosOk<T>(data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
}

export function makeAuthUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    email: 'user@example.com',
    username: 'user1',
    role: 'USER',
    isVerified: false,
    createdAt: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

export function makeUnifiedCardItem(
  overrides: Partial<UnifiedCardItem> = {}
): UnifiedCardItem {
  return {
    id: 'item-1',
    title: 'إعلان',
    images: [],
    ...overrides,
  }
}

export function makeCarDetail(overrides: Partial<CarDetailApi> = {}): CarDetailApi {
  return {
    id: 'car-1',
    version: 1,
    status: 'ACTIVE',
    title: 'سيارة',
    description: 'وصف',
    dealType: 'SALE',
    condition: 'USED',
    price: 5000,
    currency: 'OMR',
    isPriceNegotiable: false,
    viewCount: 0,
    make: 'Toyota',
    model: 'Camry',
    year: 2022,
    images: [],
    seller: {
      id: 'u1',
      username: 'seller1',
      isVerified: false,
      createdAt: '2026-01-01T00:00:00Z',
    },
    createdAt: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

export function makeBusDetail(overrides: Partial<BusDetailApi> = {}): BusDetailApi {
  return {
    id: 'bus-1',
    slug: 'bus-1',
    title: 'حافلة',
    description: 'وصف',
    dealType: 'SALE',
    hasContract: false,
    busType: 'COASTER',
    make: 'Toyota',
    model: 'Coaster',
    year: 2022,
    capacity: 30,
    price: 15000,
    currency: 'OMR',
    isPriceNegotiable: false,
    features: [],
    status: 'ACTIVE',
    hiddenByOwnerStatus: false,
    isPremium: false,
    viewCount: 0,
    userId: 'u1',
    withDriver: false,
    whatsappEnabled: false,
    user: {
      id: 'u1',
      username: 'seller1',
      isVerified: false,
      createdAt: '2026-01-01T00:00:00Z',
    },
    images: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    version: 1,
    ...overrides,
  }
}

export function makeEquipmentDetail(
  overrides: Partial<EquipmentDetailApi> = {}
): EquipmentDetailApi {
  return {
    id: 'eq-1',
    slug: 'eq-1',
    title: 'معدة',
    description: 'وصف',
    equipmentType: 'EXCAVATOR',
    dealType: 'SALE',
    features: [],
    status: 'ACTIVE',
    userId: 'u1',
    user: {
      id: 'u1',
      username: 'seller1',
      isVerified: false,
      createdAt: '2026-01-01T00:00:00Z',
    },
    images: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    version: 1,
    ...overrides,
  }
}
