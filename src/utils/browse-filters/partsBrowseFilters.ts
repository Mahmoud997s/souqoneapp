import { PartsQueryContract } from '../../types/contracts/partsQuery';
import { PartsFilterState } from '../../types/filters.types';
import { isSectionDealType } from '../../constants/options/dealType';
import { PARTS_PRICE_RANGES, PARTS_SORT_OPTIONS, type PartsListingTab } from '../../constants/parts';
import { RouteParam, toPositiveInteger, toSingleString } from './routeParams';

export { PartsFilterState };

export interface PartsRouteParams {
  category?: RouteParam;
  condition?: RouteParam;
  dealType?: RouteParam;
  isOriginal?: RouteParam;
  make?: RouteParam;
  city?: RouteParam;
  governorateId?: RouteParam;
  wilayaId?: RouteParam;
  priceMin?: RouteParam;
  priceMax?: RouteParam;
  partNumber?: RouteParam;
}

/**
 * Builds API query parameters strictly conforming to QueryPartsDto.
 * Source of truth: apps/api/src/parts/dto/query-parts.dto.ts
 */
export function buildPartsQueryParams(
  filters: PartsFilterState,
  debouncedSearch?: string
): PartsQueryContract {
  const params: PartsQueryContract = {
    limit: 30,
  };

  const search = debouncedSearch?.trim();
  if (search) {
    params.search = search;
  }

  if (filters.category) {
    params.partCategory = filters.category;
  }

  if (filters.dealType) {
    params.dealType = filters.dealType;
  }

  if (filters.make) {
    params.make = filters.make;
  }

  if (filters.condition) {
    params.condition = filters.condition;
  }

  if (filters.isOriginal !== undefined) {
    params.isOriginal = filters.isOriginal;
  }

  // F-01: governorateId and wilayaId must be numeric strings (e.g. "1", "102").
  // Legacy string codes like 'OM_MUS' are rejected by @IsNumberString().
  if (filters.governorateId !== undefined && filters.governorateId !== null && String(filters.governorateId) !== '') {
    const govStr = String(filters.governorateId);
    if (/^\d+$/.test(govStr)) {
      params.governorateId = govStr;
    }
  }

  if (filters.wilayaId !== undefined && filters.wilayaId !== null && String(filters.wilayaId) !== '') {
    const wilStr = String(filters.wilayaId);
    if (/^\d+$/.test(wilStr)) {
      params.wilayaId = wilStr;
    }
  }

  if (filters.hasWarranty !== undefined) {
    params.hasWarranty = filters.hasWarranty;
  }

  if (filters.compatibleVehicleType) {
    params.compatibleVehicleType = filters.compatibleVehicleType;
  }

  if (filters.partNumber) {
    params.partNumber = filters.partNumber;
  }

  if (filters.priceMin) {
    const pMin = parseFloat(filters.priceMin);
    if (!isNaN(pMin)) params.minPrice = String(pMin);
  }

  if (filters.priceMax) {
    const pMax = parseFloat(filters.priceMax);
    if (!isNaN(pMax)) params.maxPrice = String(pMax);
  }

  if (filters.sortBy) {
    params.sortBy = filters.sortBy;
    params.sortOrder = filters.sortOrder || 'desc';
  }

  return params;
}

/**
 * Clears a specific quick or visual filter and its dependent fields.
 */
export function clearPartsFilter(filters: PartsFilterState, id: string): PartsFilterState {
  const next: PartsFilterState = { ...filters };

  if (id === 'category') {
    delete next.category;
  } else if (id === 'make') {
    delete next.make;
    delete next.makeId;
  } else if (id === 'condition') {
    delete next.condition;
  } else if (id === 'price') {
    delete next.priceMin;
    delete next.priceMax;
    delete next.priceId;
  } else if (id === 'city' || id === 'governorate') {
    // F-01: Clears all location keys simultaneously
    delete next.city;
    delete next.governorate;
    delete next.governorateId;
    delete next.wilayaId;
  } else if (id === 'sort') {
    delete next.sortBy;
    delete next.sortOrder;
  }

  return next;
}


/**
 * Parses initial filter state from route params.
 */
export function parsePartsInitialFilters(
  params: PartsRouteParams
): PartsFilterState {
  const initial: PartsFilterState = {};

  const category = toSingleString(params.category);
  if (category) initial.category = category;

  const condition = toSingleString(params.condition);
  if (condition) initial.condition = condition;

  const dealType = toSingleString(params.dealType)?.toUpperCase();
  if (isSectionDealType('parts', dealType)) initial.dealType = dealType;

  const isOrig = toSingleString(params.isOriginal);
  if (isOrig === 'false') initial.isOriginal = false;
  else if (isOrig === 'true') initial.isOriginal = true;

  const make = toSingleString(params.make);
  if (make) initial.make = make;

  const city = toSingleString(params.city);
  if (city) initial.city = city;

  const g = toPositiveInteger(params.governorateId);
  if (g !== undefined) initial.governorateId = g;

  const w = toPositiveInteger(params.wilayaId);
  if (w !== undefined) initial.wilayaId = w;

  const pMin = toSingleString(params.priceMin);
  if (pMin) initial.priceMin = pMin;

  const pMax = toSingleString(params.priceMax);
  if (pMax) initial.priceMax = pMax;

  const pNum = toSingleString(params.partNumber);
  if (pNum) initial.partNumber = pNum;

  return initial;
}

/**
 * Merges updated route params into existing filter state without wiping other active selections (G-07).
 */
export function mergePartsRouteParams(
  prev: PartsFilterState,
  params: PartsRouteParams
): PartsFilterState {
  const next = { ...prev };

  if (params.category !== undefined) {
    next.category = toSingleString(params.category);
  }
  if (params.condition !== undefined) {
    next.condition = toSingleString(params.condition);
  }
  if (params.make !== undefined) {
    next.make = toSingleString(params.make);
  }
  if (params.city !== undefined) {
    next.city = toSingleString(params.city);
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
  if (params.priceMin !== undefined) {
    next.priceMin = toSingleString(params.priceMin);
  }
  if (params.priceMax !== undefined) {
    next.priceMax = toSingleString(params.priceMax);
  }
  if (params.partNumber !== undefined) {
    next.partNumber = toSingleString(params.partNumber);
  }
  if (params.dealType !== undefined) {
    const dealType = toSingleString(params.dealType)?.toUpperCase();
    next.dealType = isSectionDealType('parts', dealType) ? dealType : undefined;
  }
  if (params.isOriginal !== undefined) {
    const isOrig = toSingleString(params.isOriginal);
    next.isOriginal = isOrig === 'true' ? true : isOrig === 'false' ? false : undefined;
  }
  return next;
}

/** The tab the filters stand for, so the sheet, the route and a reset all move it too. */
export function getPartsListingTab(filters: Pick<PartsFilterState, 'dealType' | 'isOriginal'>): PartsListingTab {
  if (filters.dealType === 'WANTED') return 'WANTED';
  if (filters.isOriginal === undefined) return 'ALL';
  return filters.isOriginal ? 'ORIGINAL' : 'AFTERMARKET';
}

/** Each tab is one view of the section: picking it drops what the other tabs had set. */
export function applyPartsListingTab(filters: PartsFilterState, tab: PartsListingTab): PartsFilterState {
  const next: PartsFilterState = { ...filters };
  delete next.dealType;
  delete next.isOriginal;
  if (tab === 'WANTED') next.dealType = 'WANTED';
  if (tab === 'ORIGINAL') next.isOriginal = true;
  if (tab === 'AFTERMARKET') next.isOriginal = false;
  return next;
}

export type PartsDropdownKind = 'category' | 'make' | 'condition' | 'city' | 'price' | 'sort';

export interface ApplyPartsFilterExtra {
  brandName?: string;
  governorateName?: string;
}

/**
 * Pure state reducer applying a parts quick filter selection.
 */
export function applyPartsFilter(
  filters: PartsFilterState,
  dropdown: PartsDropdownKind,
  optionId: string,
  extra?: ApplyPartsFilterExtra
): PartsFilterState {
  const next: PartsFilterState = { ...filters };

  if (dropdown === 'category') {
    next.category = optionId;
  } else if (dropdown === 'make') {
    if (optionId === 'all') {
      delete next.makeId;
      delete next.make;
    } else {
      next.makeId = optionId;
      next.make = extra?.brandName || optionId;
    }
  } else if (dropdown === 'condition') {
    next.condition = optionId;
  } else if (dropdown === 'city') {
    const govId = Number(optionId);
    if (!isNaN(govId) && govId > 0) {
      next.governorateId = govId;
      if (extra?.governorateName) {
        next.governorate = extra.governorateName;
        next.city = extra.governorateName;
      }
      delete next.wilayaId;
    }
  } else if (dropdown === 'price') {
    const range = PARTS_PRICE_RANGES.find((p) => p.id === optionId);
    if (range) {
      next.priceId = optionId;
      next.priceMin = String(range.min);
      next.priceMax = range.max ? String(range.max) : '999999';
    }
  } else if (dropdown === 'sort') {
    const opt = PARTS_SORT_OPTIONS.find((s) => s.id === optionId);
    if (opt) {
      next.sortBy = opt.sortBy;
      next.sortOrder = opt.sortOrder;
    }
  }

  return next;
}

export interface NormalizedPartBrand {
  id: string;
  label: string;
  value: string;
}

/**
 * Normalizes raw API brands (from useBrands) into { id, label, value }.
 * `value` is always the canonical English `Brand.name` sent as the `make` filter;
 * `label` is `nameAr || name` for Arabic UI display. Entries without `name` are omitted.
 */
export function normalizePartBrands(
  rawBrands: Array<{ id?: string | number; name?: string; nameAr?: string | null; label?: string }>
): NormalizedPartBrand[] {
  const result: NormalizedPartBrand[] = [];
  for (const b of rawBrands) {
    const canonicalName = b.name?.trim();
    if (!canonicalName) continue;
    const id = String(b.id ?? canonicalName);
    const label = (b.nameAr && b.nameAr.trim()) || canonicalName;
    result.push({
      id,
      label,
      value: canonicalName,
    });
  }
  return result;
}

