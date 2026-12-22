import { OperatorsQueryContract } from '../../types/contracts/operatorsQuery';
import { OperatorFilterState } from '../../types/filters.types';
import { toSingleString } from './routeParams';
import { normalizeOperatorEquipmentType } from '../../constants/operators';

/**
 * Builds API query parameters strictly conforming to QueryOperatorListingsDto.
 * Source of truth: apps/api/src/equipment/dto/query-operator-listings.dto.ts
 */
export function buildOperatorQueryParams(
  searchQuery: string,
  filters: OperatorFilterState
): OperatorsQueryContract {
  const p: OperatorsQueryContract = {};

  const q = searchQuery?.trim();
  if (q) p.search = q;

  if (filters.operatorType && filters.operatorType !== 'all') {
    p.operatorType = filters.operatorType;
  }

  if (filters.equipmentType) {
    const normalized = normalizeOperatorEquipmentType(filters.equipmentType);
    if (normalized) {
      p.equipmentType = normalized;
    }
  }

  if (filters.isPriceNegotiable === true) {
    p.isPriceNegotiable = true;
  }

  if (filters.availableNow === true) {
    p.availableNow = true;
  }

  if (filters.governorateId !== undefined && filters.governorateId !== null) {
    p.governorateId = Number(filters.governorateId);
  }

  if (filters.wilayaId !== undefined && filters.wilayaId !== null) {
    p.wilayaId = Number(filters.wilayaId);
  }

  if (filters.dailyRateMin !== undefined) p.minDailyRate = filters.dailyRateMin;
  if (filters.dailyRateMax !== undefined) p.maxDailyRate = filters.dailyRateMax;

  if (filters.minExperience !== undefined) p.minExperienceYears = filters.minExperience;
  if (filters.maxExperience !== undefined) p.maxExperienceYears = filters.maxExperience;

  if (filters.sortBy) {
    if (filters.sortBy === 'dailyRate_asc') {
      p.sortBy = 'dailyRate';
      p.sortOrder = 'asc';
    } else if (filters.sortBy === 'dailyRate_desc') {
      p.sortBy = 'dailyRate';
      p.sortOrder = 'desc';
    } else if (filters.sortBy === 'experienceYears' || filters.sortBy === 'experienceYears_desc') {
      p.sortBy = 'experienceYears';
      p.sortOrder = 'desc';
    } else if (filters.sortBy === 'newest' || filters.sortBy === 'createdAt_desc') {
      p.sortBy = 'createdAt';
      p.sortOrder = 'desc';
    } else {
      p.sortBy = filters.sortBy;
    }
  }

  return p;
}

/**
 * Clears an operator filter property and its associated state.
 */
export function clearOperatorFilter(
  filters: OperatorFilterState,
  id: string
): OperatorFilterState {
  const next: OperatorFilterState = { ...filters };

  if (id === 'operatorType') {
    delete next.operatorType;
  } else if (id === 'governorate' || id === 'city') {
    delete next.governorateId;
    delete next.wilayaId;
    delete next.governorateName;
    delete next.wilayaName;
    delete (next as Record<string, unknown>).governorate;
    delete (next as Record<string, unknown>).city;
  } else if (id === 'rate' || id === 'dailyRate') {
    delete next.dailyRateMin;
    delete next.dailyRateMax;
  } else if (id === 'experience') {
    delete next.minExperience;
    delete next.maxExperience;
  } else if (id === 'equipmentType' || id === 'category') {
    delete next.equipmentType;
  } else if (id === 'negotiable') {
    delete next.isPriceNegotiable;
  } else if (id === 'availableNow') {
    delete next.availableNow;
  } else if (id === 'sort') {
    delete next.sortBy;
  }

  return next;
}

/**
 * Safely parses a positive integer ID from a route parameter.
 * Rule: Accepts single positive whole numbers; for repeated parameters (arrays),
 * evaluates the first element; invalid formats return undefined.
 */
function toPositiveInteger(val: unknown): number | undefined {
  const first = Array.isArray(val) ? val[0] : val;
  const str = toSingleString(first);
  if (!str || !/^\d+$/.test(str)) return undefined;
  const num = Number(str);
  return num > 0 ? num : undefined;
}

/**
 * Merges updated route params into existing operator filters (G-07).
 */
export function mergeOperatorRouteParams(
  prev: OperatorFilterState,
  params: Record<string, unknown>
): OperatorFilterState {
  const next = { ...prev };
  const opType = toSingleString(params.operatorType);
  if (opType && opType !== 'all') {
    next.operatorType = opType;
  }
  if (params.governorateId !== undefined) {
    const governorateId = toPositiveInteger(params.governorateId);
    if (
      governorateId !== undefined &&
      governorateId !== prev.governorateId &&
      params.wilayaId === undefined
    ) {
      next.wilayaId = undefined;
    }
    next.governorateId = governorateId;
  }
  if (params.wilayaId !== undefined) {
    next.wilayaId = toPositiveInteger(params.wilayaId);
  }
  if (toSingleString(params.availableNow) === 'true') {
    next.availableNow = true;
  }
  return next;
}
