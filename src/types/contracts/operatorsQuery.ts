/** The only sort fields QueryOperatorListingsDto accepts. */
export type OperatorSortField = 'createdAt' | 'dailyRate' | 'hourlyRate' | 'experienceYears' | 'viewCount';

/**
 * Operator listings query parameters contract.
 * Source of truth: apps/api/src/equipment/dto/query-operator-listings.dto.ts
 * The server rejects any other key with 400.
 * operatorType, equipmentType and the other enum values stay plain strings: options-contract.json is their source.
 */
export interface OperatorsQueryContract {
  operatorType?: string;
  equipmentType?: string;
  isPriceNegotiable?: boolean;
  governorateId?: number;
  wilayaId?: number;
  search?: string;
  sortBy?: OperatorSortField;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  userId?: string;
  minDailyRate?: number;
  maxDailyRate?: number;
  minHourlyRate?: number;
  maxHourlyRate?: number;
  minExperienceYears?: number;
  maxExperienceYears?: number;
  availableNow?: boolean;
}

/** Compared with the server's own list in backendQueryContracts.spec. @internal */
export const OPERATORS_QUERY_ALLOW_LIST = [
  'operatorType',
  'equipmentType',
  'isPriceNegotiable',
  'governorateId',
  'wilayaId',
  'search',
  'sortBy',
  'sortOrder',
  'page',
  'limit',
  'userId',
  'minDailyRate',
  'maxDailyRate',
  'minHourlyRate',
  'maxHourlyRate',
  'minExperienceYears',
  'maxExperienceYears',
  'availableNow',
] as const satisfies readonly (keyof OperatorsQueryContract)[];
