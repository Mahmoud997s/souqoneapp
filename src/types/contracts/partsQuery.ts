/** The only sort fields QueryPartsDto accepts. */
export type PartsSortField = 'createdAt' | 'price' | 'viewCount';

export type PartsSortOrder = 'asc' | 'desc';

/**
 * Parts query parameters contract.
 * Source of truth: apps/api/src/parts/dto/query-parts.dto.ts
 * The server rejects any other key with 400.
 * dealType, condition and the other enum values stay plain strings: options-contract.json is their source.
 */
export interface PartsQueryContract {
  search?: string;
  partCategory?: string;
  dealType?: string;
  condition?: string;
  make?: string;
  governorateId?: string;
  wilayaId?: string;
  partNumber?: string;
  isOriginal?: boolean;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: PartsSortField;
  sortOrder?: PartsSortOrder;
  page?: number;
  limit?: number;
  sellerId?: string;
  hasWarranty?: boolean;
  compatibleVehicleType?: string;
}

/** Compared with the server's own list in backendQueryContracts.spec. @internal */
export const PARTS_QUERY_ALLOW_LIST = [
  'search',
  'partCategory',
  'dealType',
  'condition',
  'make',
  'governorateId',
  'wilayaId',
  'partNumber',
  'isOriginal',
  'minPrice',
  'maxPrice',
  'sortBy',
  'sortOrder',
  'page',
  'limit',
  'sellerId',
  'hasWarranty',
  'compatibleVehicleType',
] as const satisfies readonly (keyof PartsQueryContract)[];
