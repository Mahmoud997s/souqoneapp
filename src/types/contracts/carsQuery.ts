/**
 * Contract allow-list for Cars Browse Query Parameters.
 * Corresponds to QueryListingsDto and backend query parameters.
 */
export interface CarsQuery {
  limit?: number;
  page?: number;
  search?: string;
  make?: string;
  model?: string;
  trim?: string;
  yearMin?: number;
  yearMax?: number;
  priceMin?: number;
  priceMax?: number;
  mileageMin?: number;
  mileageMax?: number;
  fuelType?: string;
  transmission?: string;
  condition?: string;
  conditions?: string;
  bodyType?: string;
  governorateId?: number;
  wilayaId?: number;
  status?: string;
  listingType?: string;
  sortBy?: string;
  sortOrder?: string;
  sellerId?: string;
  isPremium?: boolean;
  [key: string]: unknown;
}

export const CARS_QUERY_ALLOWED_KEYS: readonly string[] = [
  'limit',
  'page',
  'search',
  'make',
  'model',
  'trim',
  'yearMin',
  'yearMax',
  'priceMin',
  'priceMax',
  'mileageMin',
  'mileageMax',
  'fuelType',
  'transmission',
  'condition',
  'conditions',
  'bodyType',
  'governorateId',
  'wilayaId',
  'status',
  'listingType',
  'sortBy',
  'sortOrder',
  'sellerId',
  'isPremium',
] as const;
