import { OperatorsQueryContract } from '../../types/contracts/operatorsQuery';
import { OperatorFilterState, OperatorSortOption } from '../../types/filters.types';
import { RouteParam, toPositiveInteger, toSingleString } from './routeParams';
import { normalizeOperatorEquipmentType } from '../../constants/operators';

export interface OperatorsRouteParams {
  operatorType?: RouteParam;
  governorateId?: RouteParam;
  wilayaId?: RouteParam;
  availableNow?: RouteParam;
}

const OPERATOR_SORT_QUERY: Record<
  OperatorSortOption,
  Required<Pick<OperatorsQueryContract, 'sortBy' | 'sortOrder'>>
> = {
  createdAt_desc: { sortBy: 'createdAt', sortOrder: 'desc' },
  experienceYears_desc: { sortBy: 'experienceYears', sortOrder: 'desc' },
  dailyRate_asc: { sortBy: 'dailyRate', sortOrder: 'asc' },
  dailyRate_desc: { sortBy: 'dailyRate', sortOrder: 'desc' },
};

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
    const { sortBy, sortOrder } = OPERATOR_SORT_QUERY[filters.sortBy];
    p.sortBy = sortBy;
    p.sortOrder = sortOrder;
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
 * Merges updated route params into existing operator filters (G-07).
 */
export function mergeOperatorRouteParams(
  prev: OperatorFilterState,
  params: OperatorsRouteParams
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
