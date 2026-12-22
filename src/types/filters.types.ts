import type { CarSortField, CarSortOrder } from './contracts/carsQuery';
import type { PartsSortField, PartsSortOrder } from './contracts/partsQuery';

export interface FilterState {
  dealType?: string;
  sortBy?: CarSortField;
  sortOrder?: CarSortOrder;
  priceMin?: string;
  priceMax?: string;
  yearMin?: string;
  yearMax?: string;
  mileageMin?: string;
  mileageMax?: string;
  makeId?: string;
  make?: string;
  modelId?: string;
  model?: string;
  trim?: string;
  governorate?: string;
  city?: string;
  governorateId?: number;
  wilayaId?: number;
  transmission?: string;
  condition?: string;
  bodyType?: string;
  driveType?: string;
  fuelType?: string;
}

export interface PartsFilterState {
  category?: string;
  dealType?: string;
  condition?: string;
  isOriginal?: boolean;
  makeId?: string;
  make?: string;
  priceMin?: string;
  priceMax?: string;
  priceId?: string;
  governorate?: string;
  city?: string;
  governorateId?: number;
  wilayaId?: number;
  partNumber?: string;
  sortBy?: PartsSortField;
  sortOrder?: PartsSortOrder;
  hasWarranty?: boolean;
  compatibleVehicleType?: string;
}

export interface ServicesFilterState {
  serviceType?: string;
  providerType?: string;
  governorate?: string;
  city?: string;
  governorateId?: number;
  wilayaId?: number;
  isHomeService?: boolean;
  specializations?: string[];
  isOpenNow?: boolean;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
}

/** The sort choices of the operators filter sheet; the query builder maps each one to a field and a direction. */
export type OperatorSortOption =
  | 'createdAt_desc'
  | 'experienceYears_desc'
  | 'dailyRate_asc'
  | 'dailyRate_desc';

export interface OperatorFilterState {
  operatorType?: string;
  equipmentType?: string;
  governorateId?: number;
  wilayaId?: number;
  governorateName?: string;
  wilayaName?: string;
  experienceLevel?: string;
  minExperience?: number;
  maxExperience?: number;
  dailyRateMin?: number;
  dailyRateMax?: number;
  isPriceNegotiable?: boolean;
  /** Only operators whose owner switched "available for work" on. */
  availableNow?: boolean;
  sortBy?: OperatorSortOption;
}
