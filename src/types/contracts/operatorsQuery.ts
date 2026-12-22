/**
 * Operator listings query parameters contract.
 * Source of truth: apps/api/src/equipment/dto/query-operator-listings.dto.ts
 */
export interface OperatorsQueryContract {
  [key: string]: unknown;
  operatorType?: string;
  equipmentType?: string;
  isPriceNegotiable?: boolean;
  governorateId?: number;
  wilayaId?: number;
  search?: string;
  sortBy?: string;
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
] as const;
