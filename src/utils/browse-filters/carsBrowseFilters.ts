import { CarsQuery } from '../../types/contracts/carsQuery';
import { FilterState } from '../../types/filters.types';
import { buildConditionParams } from '../../constants/options/conditions';
import { isSectionDealType } from '../../constants/options/dealType';
import { toSingleString } from './routeParams';

export interface CarsFilterState extends FilterState {
  priceId?: string;
}

export interface CarsRouteParams {
  dealType?: string | string[];
  type?: string | string[];
  condition?: string | string[];
  make?: string | string[];
  brandId?: string | string[];
  search?: string | string[];
  [key: string]: unknown;
}

export function decodeSearchParam(search?: unknown): string {
  const str = toSingleString(search);
  if (!str) return '';
  try {
    return decodeURIComponent(str).trim();
  } catch {
    return str.trim();
  }
}

export function parseCarsFiltersFromParams(params: CarsRouteParams): CarsFilterState {
  const initialFilters: CarsFilterState = {};
  const t = toSingleString(params.type)?.toLowerCase();

  if (t === 'used') {
    initialFilters.condition = 'USED';
  } else if (t === 'new') {
    initialFilters.condition = 'NEW';
  }

  const dealType = toSingleString(params.dealType)?.toUpperCase();
  if (isSectionDealType('cars', dealType)) {
    initialFilters.dealType = dealType;
  }

  const cond = toSingleString(params.condition);
  if (cond) {
    initialFilters.condition = cond.toUpperCase();
  }

  const make = toSingleString(params.make);
  if (make) {
    initialFilters.make = make;
  }

  const brandId = toSingleString(params.brandId);
  if (brandId) {
    initialFilters.makeId = brandId;
  }

  return initialFilters;
}

export function mergeCarsRouteParams(
  currentFilters: CarsFilterState,
  params: CarsRouteParams
): CarsFilterState {
  const parsed = parseCarsFiltersFromParams(params);
  return {
    ...currentFilters,
    ...parsed,
  };
}

/**
 * F-03 Cars: ONE clearMake removes make, makeId, model, modelId, trim.
 * Used by BOTH the quick chip clear and the visual make clear.
 */
export function clearCarsMake(filters: CarsFilterState): CarsFilterState {
  const next = { ...filters };
  delete next.make;
  delete next.makeId;
  delete next.model;
  delete next.modelId;
  delete next.trim;
  return next;
}

export function clearCarsQuickFilter(filters: CarsFilterState, id: string): CarsFilterState {
  if (id === 'make') {
    return clearCarsMake(filters);
  }

  const next = { ...filters };
  if (id === 'city') {
    delete next.city;
    delete next.wilayaId;
    delete next.governorateId;
    delete next.governorate;
  } else if (id === 'year') {
    delete next.yearMin;
    delete next.yearMax;
  } else if (id === 'price') {
    delete next.priceMin;
    delete next.priceMax;
    delete next.priceId;
  } else if (id === 'type') {
    delete next.bodyType;
  } else if (id === 'sort') {
    delete next.sortBy;
    delete next.sortOrder;
  }
  return next;
}

export function applyCarsQuickFilter(
  currentFilters: CarsFilterState,
  type: 'make' | 'model' | 'city' | 'price' | 'type',
  valueId: string,
  valueName?: string,
  min?: number,
  max?: number,
  extraId?: number
): CarsFilterState {
  if (type === 'make') {
    if (!valueId || valueId === currentFilters.makeId) {
      return clearCarsMake(currentFilters);
    }
    const next = { ...currentFilters };
    next.makeId = valueId;
    next.make = valueName;
    if (valueId !== currentFilters.makeId) {
      delete next.modelId;
      delete next.model;
      delete next.trim;
    }
    return next;
  }

  if (type === 'model') {
    if (!valueId || valueId === currentFilters.modelId) {
      const next = { ...currentFilters };
      delete next.modelId;
      delete next.model;
      return next;
    }
    return { ...currentFilters, modelId: valueId, model: valueName };
  }

  if (type === 'city') {
    if (!valueId || valueId === String(currentFilters.wilayaId)) {
      const next = { ...currentFilters };
      delete next.wilayaId;
      delete next.governorateId;
      delete next.city;
      delete next.governorate;
      return next;
    }
    return {
      ...currentFilters,
      wilayaId: Number(valueId),
      governorateId: extraId,
      city: valueName,
    };
  }

  if (type === 'price') {
    if (!valueId || valueId === currentFilters.priceId) {
      const next = { ...currentFilters };
      delete next.priceMin;
      delete next.priceMax;
      delete next.priceId;
      return next;
    }
    return {
      ...currentFilters,
      priceMin: min !== undefined ? min.toString() : undefined,
      priceMax: max !== undefined ? max.toString() : undefined,
      priceId: valueId,
    };
  }

  if (type === 'type') {
    const upper = valueId.toUpperCase();
    if (!valueId || upper === currentFilters.bodyType) {
      const next = { ...currentFilters };
      delete next.bodyType;
      return next;
    }
    return { ...currentFilters, bodyType: upper };
  }

  return currentFilters;
}

function parseNumberFilter(value?: string): number | undefined {
  const parsed = parseFloat(value ?? '');
  return Number.isNaN(parsed) ? undefined : parsed;
}

function parseLocationFilter(value?: number): number | undefined {
  const parsed = parseInt(String(value), 10);
  return parsed > 0 ? parsed : undefined;
}

type CarsRangeParams = Pick<
  CarsQuery,
  'yearMin' | 'yearMax' | 'priceMin' | 'priceMax' | 'mileageMin' | 'mileageMax'
>;

function buildCarsRangeParams(filters: CarsFilterState): CarsRangeParams {
  const params: CarsRangeParams = {};
  const yearMin = parseNumberFilter(filters.yearMin);
  if (yearMin !== undefined) params.yearMin = yearMin;
  const yearMax = parseNumberFilter(filters.yearMax);
  if (yearMax !== undefined) params.yearMax = yearMax;
  const priceMin = parseNumberFilter(filters.priceMin);
  if (priceMin !== undefined) params.priceMin = priceMin;
  const priceMax = parseNumberFilter(filters.priceMax);
  if (priceMax !== undefined) params.priceMax = priceMax;
  const mileageMin = parseNumberFilter(filters.mileageMin);
  if (mileageMin !== undefined) params.mileageMin = mileageMin;
  const mileageMax = parseNumberFilter(filters.mileageMax);
  if (mileageMax !== undefined) params.mileageMax = mileageMax;
  return params;
}

type CarsLocationParams = Pick<CarsQuery, 'governorateId' | 'wilayaId'>;

function buildCarsLocationParams(filters: CarsFilterState): CarsLocationParams {
  const params: CarsLocationParams = {};
  const governorateId = parseLocationFilter(filters.governorateId);
  if (governorateId !== undefined) params.governorateId = governorateId;
  const wilayaId = parseLocationFilter(filters.wilayaId);
  if (wilayaId !== undefined) params.wilayaId = wilayaId;
  return params;
}

type CarsAttributeParams = Pick<
  CarsQuery,
  'model' | 'trim' | 'fuelType' | 'transmission' | 'condition' | 'conditions' | 'bodyType'
>;

function buildCarsAttributeParams(filters: CarsFilterState): CarsAttributeParams {
  const params: CarsAttributeParams = {};
  if (filters.model) params.model = filters.model;
  if (filters.trim) params.trim = filters.trim;
  if (filters.fuelType) params.fuelType = filters.fuelType;
  if (filters.transmission) params.transmission = filters.transmission;
  const { condition, conditions } = buildConditionParams(filters.condition);
  if (condition) params.condition = condition;
  if (conditions) params.conditions = conditions;
  if (filters.bodyType) params.bodyType = filters.bodyType;
  return params;
}

type CarsListingParams = Pick<CarsQuery, 'dealType' | 'sortBy' | 'sortOrder'>;

function buildCarsListingParams(filters: CarsFilterState): CarsListingParams {
  const params: CarsListingParams = {};
  if (filters.dealType) params.dealType = filters.dealType;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;
  return params;
}

export function buildCarsQueryParams(
  filters: CarsFilterState,
  debouncedSearchQuery = '',
  selectedBrandName?: string,
  limit = 30
): CarsQuery {
  const params: CarsQuery = { limit };

  const search = debouncedSearchQuery.trim();
  if (search) params.search = search;

  // Selected brand name / carousel takes priority
  const make = selectedBrandName || filters.make;
  if (make) params.make = make;

  return {
    ...params,
    ...buildCarsAttributeParams(filters),
    ...buildCarsRangeParams(filters),
    ...buildCarsLocationParams(filters),
    ...buildCarsListingParams(filters),
  };
}

export function countCarsActiveFilters(
  filters: CarsFilterState,
  selectedBrandId?: string
): number {
  let count = 0;
  if (selectedBrandId || filters.makeId || filters.make) count++;
  const skipKeys = new Set(['makeId', 'make', 'modelId', 'priceId']);
  Object.entries(filters).forEach(([key, val]) => {
    if (skipKeys.has(key)) return;
    if (val !== undefined && val !== '') count++;
  });
  return count;
}
