/** The only sort values QueryEquipmentListingsDto accepts. */
export type EquipmentSort = 'price_asc' | 'price_desc' | 'year_desc' | 'views_desc';

/**
 * Equipment query parameters contract.
 * Source of truth: apps/api/src/equipment/dto/query-equipment-listings.dto.ts
 * The server rejects any other key with 400.
 * dealType, condition and the other enum values stay plain strings: options-contract.json is their source.
 */
export interface EquipmentQueryContract {
  equipmentType?: string;
  dealType?: string;
  governorateId?: number;
  wilayaId?: number;
  search?: string;
  sortBy?: EquipmentSort;
  page?: number;
  limit?: number;
  userId?: string;
  condition?: string;
  conditions?: string;
  minPrice?: number;
  maxPrice?: number;
  make?: string;
  model?: string;
  yearMin?: number;
  yearMax?: number;
  hoursUsedMin?: number;
  hoursUsedMax?: number;
}

/** Compared with the server's own list in backendQueryContracts.spec. @internal */
export const EQUIPMENT_QUERY_ALLOW_LIST = [
  'equipmentType',
  'dealType',
  'governorateId',
  'wilayaId',
  'search',
  'sortBy',
  'page',
  'limit',
  'userId',
  'condition',
  'conditions',
  'minPrice',
  'maxPrice',
  'make',
  'model',
  'yearMin',
  'yearMax',
  'hoursUsedMin',
  'hoursUsedMax',
] as const satisfies readonly (keyof EquipmentQueryContract)[];
