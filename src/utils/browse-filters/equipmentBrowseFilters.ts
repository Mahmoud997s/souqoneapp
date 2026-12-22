import { EquipmentQueryContract, EquipmentSort } from '../../types/contracts/equipmentQuery';
import { buildConditionParams } from '../../constants/options/conditions';
import { isSectionDealType } from '../../constants/options/dealType';
import { RouteParam, toPositiveInteger, toSingleString } from './routeParams';

export interface EquipmentFilterState {
  equipmentType?: string;
  categoryId?: string;
  dealType?: string;
  governorateId?: number;
  wilayaId?: number;
  governorate?: string;
  city?: string;
  condition?: string;
  conditionId?: string;
  priceMin?: string;
  priceMax?: string;
  priceId?: string;
  yearMin?: string;
  yearMax?: string;
  yearId?: string;
  hoursMin?: string;
  hoursMax?: string;
  hoursId?: string;
  make?: string;
  model?: string;
  sortBy?: EquipmentSort;
}

export interface EquipmentRouteParams {
  type?: RouteParam;
  dealType?: RouteParam;
  equipmentType?: RouteParam;
  governorateId?: RouteParam;
  wilayaId?: RouteParam;
}

/**
 * Builds API query parameters strictly conforming to QueryEquipmentListingsDto.
 * Source of truth: apps/api/src/equipment/dto/query-equipment-listings.dto.ts
 */
export function buildEquipmentQueryParams(
  filters: EquipmentFilterState,
  debouncedSearch?: string
): EquipmentQueryContract {
  const params: EquipmentQueryContract = {
    limit: 30,
  };

  const search = debouncedSearch?.trim();
  if (search) {
    params.search = search;
  }

  if (filters.equipmentType) params.equipmentType = filters.equipmentType;
  if (filters.dealType) params.dealType = filters.dealType;

  if (filters.governorateId !== undefined && filters.governorateId !== null) {
    const govNum = Number(filters.governorateId);
    if (!isNaN(govNum) && govNum > 0) params.governorateId = govNum;
  }

  if (filters.wilayaId !== undefined && filters.wilayaId !== null) {
    const wilNum = Number(filters.wilayaId);
    if (!isNaN(wilNum) && wilNum > 0) params.wilayaId = wilNum;
  }

  const { condition, conditions } = buildConditionParams(filters.condition);
  if (condition) params.condition = condition;
  if (conditions) params.conditions = conditions;
  if (filters.make) params.make = filters.make;
  if (filters.model) params.model = filters.model;
  if (filters.sortBy) params.sortBy = filters.sortBy;

  if (filters.priceMin) {
    const p = parseFloat(filters.priceMin);
    if (!isNaN(p)) params.minPrice = p;
  }
  if (filters.priceMax) {
    const p = parseFloat(filters.priceMax);
    if (!isNaN(p)) params.maxPrice = p;
  }

  if (filters.yearMin) {
    const y = parseInt(filters.yearMin, 10);
    if (!isNaN(y)) params.yearMin = y;
  }
  if (filters.yearMax) {
    const y = parseInt(filters.yearMax, 10);
    if (!isNaN(y)) params.yearMax = y;
  }

  if (filters.hoursMin) {
    const h = parseInt(filters.hoursMin, 10);
    if (!isNaN(h)) params.hoursUsedMin = h;
  }
  if (filters.hoursMax) {
    const h = parseInt(filters.hoursMax, 10);
    if (!isNaN(h)) params.hoursUsedMax = h;
  }

  return params;
}

/**
 * Clears a specific quick or visual filter and its dependent fields.
 */
export function clearEquipmentFilter(
  filters: EquipmentFilterState,
  id: string
): EquipmentFilterState {
  const next: EquipmentFilterState = { ...filters };

  if (id === 'governorate' || id === 'city') {
    delete next.governorateId;
    delete next.wilayaId;
    delete next.governorate;
    delete next.city;
  } else if (id === 'category') {
    delete next.equipmentType;
    delete next.categoryId;
  } else if (id === 'condition') {
    delete next.condition;
    delete next.conditionId;
  } else if (id === 'price') {
    delete next.priceMin;
    delete next.priceMax;
    delete next.priceId;
  } else if (id === 'year') {
    delete next.yearMin;
    delete next.yearMax;
    delete next.yearId;
  } else if (id === 'hours') {
    delete next.hoursMin;
    delete next.hoursMax;
    delete next.hoursId;
  } else if (id === 'make') {
    delete next.make;
    delete next.model;
  } else if (id === 'sort') {
    delete next.sortBy;
  }

  return next;
}


/**
 * Parses initial filter state from route params.
 */
export function parseEquipmentInitialFilters(
  params: EquipmentRouteParams
): EquipmentFilterState {
  const initial: EquipmentFilterState = {};
  const rawType = toSingleString(params.type);
  const t = rawType?.toLowerCase();

  if (t === 'used') {
    initial.condition = 'USED';
    initial.conditionId = 'USED';
  } else if (t === 'new') {
    initial.condition = 'NEW';
    initial.conditionId = 'NEW';
  }

  const dealType = toSingleString(params.dealType)?.toUpperCase();
  if (isSectionDealType('equipment', dealType)) {
    initial.dealType = dealType;
  }

  const eqType = toSingleString(params.equipmentType);
  if (eqType) {
    initial.equipmentType = eqType;
    initial.categoryId = eqType;
  }

  const govId = toPositiveInteger(params.governorateId);
  if (govId !== undefined) initial.governorateId = govId;

  const wilId = toPositiveInteger(params.wilayaId);
  if (wilId !== undefined) initial.wilayaId = wilId;

  return initial;
}

/**
 * Merges updated route params into existing filter state without wiping active selections (G-07).
 */
export function mergeEquipmentRouteParams(
  prev: EquipmentFilterState,
  params: EquipmentRouteParams
): EquipmentFilterState {
  const next = { ...prev };
  const rawType = toSingleString(params.type);
  const t = rawType?.toLowerCase();

  if (t === 'used') {
    next.condition = 'USED';
    next.conditionId = 'USED';
  } else if (t === 'new') {
    next.condition = 'NEW';
    next.conditionId = 'NEW';
  }

  const dealType = toSingleString(params.dealType)?.toUpperCase();
  if (isSectionDealType('equipment', dealType)) {
    next.dealType = dealType;
  }

  if (params.equipmentType !== undefined) {
    const eqType = toSingleString(params.equipmentType);
    next.equipmentType = eqType;
    next.categoryId = eqType;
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

  return next;
}

export type EquipmentDropdownKind =
  | 'category'
  | 'condition'
  | 'price'
  | 'year'
  | 'hours'
  | 'governorate';

export const EQUIPMENT_PRICE_RANGES = [
  { id: 'all', label: 'الكل', min: '', max: '' },
  { id: 'p1', label: 'أقل من 50 ر.ع', min: '0', max: '50' },
  { id: 'p2', label: '50 - 100 ر.ع', min: '50', max: '100' },
  { id: 'p3', label: '100 - 500 ر.ع', min: '100', max: '500' },
  { id: 'p4', label: '500 - 1,000 ر.ع', min: '500', max: '1000' },
  { id: 'p5', label: '1,000 - 5,000 ر.ع', min: '1000', max: '5000' },
  { id: 'p6', label: '5,000 - 10,000 ر.ع', min: '5000', max: '10000' },
  { id: 'p7', label: 'أكثر من 10,000 ر.ع', min: '10000', max: '9999999' },
];

/**
 * Manufacturing-year ranges of the quick filter, counted back from the current year. The newest one
 * is open-ended because next year's models are already on sale.
 */
export function buildEquipmentYearRanges(currentYear: number) {
  const range = (id: string, newestAge: number, oldestAge: number) => {
    const min = String(currentYear - oldestAge);
    const max = String(currentYear - newestAge);
    return { id, label: `${min} - ${max}`, min, max };
  };
  const newestMin = String(currentYear - 2);
  const oldestMax = currentYear - 10;
  return [
    { id: 'all', label: 'الكل', min: '', max: '' },
    { id: 'y1', label: `${newestMin} وأحدث`, min: newestMin, max: '' },
    range('y2', 3, 5),
    range('y3', 6, 9),
    { id: 'y4', label: `أقدم من ${oldestMax + 1}`, min: '1900', max: String(oldestMax) },
  ];
}

export const EQUIPMENT_YEAR_RANGES = buildEquipmentYearRanges(new Date().getFullYear());

/** The quick-filter range the year filter stands for; the sheet's own bounds match none of them. */
export function getEquipmentYearRange(filters: Pick<EquipmentFilterState, 'yearMin' | 'yearMax'>) {
  const { yearMin = '', yearMax = '' } = filters;
  return EQUIPMENT_YEAR_RANGES.find((range) => range.min === yearMin && range.max === yearMax);
}

export const EQUIPMENT_HOURS_RANGES = [
  { id: 'all', label: 'الكل', min: '', max: '' },
  { id: 'h1', label: 'أقل من 1,000 ساعة', min: '0', max: '1000' },
  { id: 'h2', label: '1,000 - 3,000 ساعة', min: '1000', max: '3000' },
  { id: 'h3', label: '3,000 - 5,000 ساعة', min: '3000', max: '5000' },
  { id: 'h4', label: 'أكثر من 5,000 ساعة', min: '5000', max: '999999' },
];

/** Upper-bound presets offered by the filter sheet. */
export const EQUIPMENT_HOURS_LIMITS = [
  { id: 'all', label: 'الكل', max: '' },
  { id: 'max_1000', label: 'أقل من 1,000 ساعة', max: '1000' },
  { id: 'max_3000', label: 'أقل من 3,000 ساعة', max: '3000' },
  { id: 'max_5000', label: 'أقل من 5,000 ساعة', max: '5000' },
  { id: 'max_10000', label: 'أقل من 10,000 ساعة', max: '10000' },
];

/**
 * Names the selected hours filter. The quick chip picks a range and the sheet an upper bound,
 * so the two can share the same maximum and still mean different filters.
 */
export function getEquipmentHoursLabel(
  filters: Pick<EquipmentFilterState, 'hoursMin' | 'hoursMax'>
): string | undefined {
  if (!filters.hoursMin && !filters.hoursMax) return undefined;
  const options = filters.hoursMin
    ? EQUIPMENT_HOURS_RANGES.filter((range) => range.min === filters.hoursMin)
    : EQUIPMENT_HOURS_LIMITS;
  return options.find((option) => option.max === filters.hoursMax)?.label;
}

/**
 * Pure state reducer applying an equipment quick filter selection.
 */
export function applyEquipmentFilter(
  filters: EquipmentFilterState,
  dropdown: EquipmentDropdownKind,
  optionId: string
): EquipmentFilterState {
  const next: EquipmentFilterState = { ...filters };

  if (dropdown === 'category') {
    next.equipmentType = optionId;
    next.categoryId = optionId;
  } else if (dropdown === 'condition') {
    next.condition = optionId;
    next.conditionId = optionId;
  } else if (dropdown === 'price') {
    if (optionId === 'all') {
      delete next.priceMin;
      delete next.priceMax;
      delete next.priceId;
    } else {
      const range = EQUIPMENT_PRICE_RANGES.find((r) => r.id === optionId);
      if (range) {
        next.priceId = optionId;
        next.priceMin = range.min;
        next.priceMax = range.max;
      }
    }
  } else if (dropdown === 'year') {
    if (optionId === 'all') {
      delete next.yearMin;
      delete next.yearMax;
      delete next.yearId;
    } else {
      const range = EQUIPMENT_YEAR_RANGES.find((r) => r.id === optionId);
      if (range) {
        next.yearId = optionId;
        next.yearMin = range.min;
        next.yearMax = range.max;
      }
    }
  } else if (dropdown === 'hours') {
    if (optionId === 'all') {
      delete next.hoursMin;
      delete next.hoursMax;
      delete next.hoursId;
    } else {
      const range = EQUIPMENT_HOURS_RANGES.find((r) => r.id === optionId);
      if (range) {
        next.hoursId = optionId;
        next.hoursMin = range.min;
        next.hoursMax = range.max;
      }
    }
  } else if (dropdown === 'governorate') {
    const govId = Number(optionId);
    if (!isNaN(govId) && govId > 0) {
      next.governorateId = govId;
      delete next.wilayaId;
      delete next.city;
      delete next.governorate;
    }
  }

  return next;
}

