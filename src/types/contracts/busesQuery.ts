/** The only sort values QueryBusListingsDto accepts. */
export type BusSort = 'newest' | 'price_asc' | 'price_desc' | 'popular';

/**
 * Buses query parameters contract.
 * Source of truth: apps/api/src/buses/dto/query-bus-listings.dto.ts
 * The server rejects any other key with 400.
 * dealType, condition and the other enum values stay plain strings: options-contract.json is their source.
 */
export interface BusesQueryContract {
  search?: string;
  dealType?: string;
  hasContract?: boolean;
  busType?: string;
  make?: string;
  governorateId?: string;
  wilayaId?: string;
  minPrice?: string;
  maxPrice?: string;
  priceMin?: string;
  priceMax?: string;
  minCapacity?: string;
  maxCapacity?: string;
  capacityMin?: string;
  capacityMax?: string;
  sort?: BusSort;
  page?: number;
  limit?: number;
  userId?: string;
  isPremium?: 'true' | 'false';
  condition?: string;
  transmission?: string;
  fuelType?: string;
  yearMin?: string;
  yearMax?: string;
}

/** Compared with the server's own list in backendQueryContracts.spec. @internal */
export const BUSES_QUERY_ALLOW_LIST = [
  'search',
  'dealType',
  'hasContract',
  'busType',
  'make',
  'governorateId',
  'wilayaId',
  'minPrice',
  'maxPrice',
  'priceMin',
  'priceMax',
  'minCapacity',
  'maxCapacity',
  'capacityMin',
  'capacityMax',
  'sort',
  'page',
  'limit',
  'userId',
  'isPremium',
  'condition',
  'transmission',
  'fuelType',
  'yearMin',
  'yearMax',
] as const satisfies readonly (keyof BusesQueryContract)[];
