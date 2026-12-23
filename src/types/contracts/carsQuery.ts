/** The only sort fields QueryListingsDto accepts. */
export type CarSortField = 'createdAt' | 'price' | 'year' | 'mileage' | 'viewCount';

export type CarSortOrder = 'asc' | 'desc';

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
  driveType?: string;
  governorateId?: number;
  wilayaId?: number;
  status?: string;
  dealType?: string;
  sortBy?: CarSortField;
  sortOrder?: CarSortOrder;
  sellerId?: string;
}

/** Compared with the server's own list in backendQueryContracts.spec. @internal */
export const CARS_QUERY_ALLOWED_KEYS = [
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
  'driveType',
  'governorateId',
  'wilayaId',
  'status',
  'dealType',
  'sortBy',
  'sortOrder',
  'sellerId',
] as const satisfies readonly (keyof CarsQuery)[];
