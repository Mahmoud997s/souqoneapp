import {
  BROWSE_BODY_TYPES as CAR_BROWSE_BODY_TYPES,
  TRANSMISSION_TYPES as CAR_TRANSMISSION_TYPES,
  CONDITION_TYPES as CAR_CONDITION_TYPES,
  FUEL_TYPES as CAR_FUEL_TYPES,
  DRIVE_TYPES as CAR_DRIVE_TYPES,
  CAR_DEAL_TYPES,
} from './cars';
import type { CarSortField, CarSortOrder } from '../types/contracts/carsQuery';

export interface FilterOption {
  value: string;
  labelAr: string;
  labelEn?: string;
}

export { GOVERNORATE_OPTIONS, WILAYAT_BY_GOVERNORATE } from './locations';

const toFilterOptions = (
  items: ReadonlyArray<{ value: string; label: string }>
): FilterOption[] => items.map(({ value, label }) => ({ value, labelAr: label }));

export const BODY_TYPES: FilterOption[] = toFilterOptions(CAR_BROWSE_BODY_TYPES);

export const TRANSMISSION_TYPES: FilterOption[] = toFilterOptions(CAR_TRANSMISSION_TYPES);

export const CONDITIONS: FilterOption[] = toFilterOptions(CAR_CONDITION_TYPES);

export const FUEL_TYPES: FilterOption[] = toFilterOptions(CAR_FUEL_TYPES);

export const DRIVE_TYPES: FilterOption[] = toFilterOptions(CAR_DRIVE_TYPES);

export const CAR_DEAL_TYPE_OPTIONS: FilterOption[] = toFilterOptions(CAR_DEAL_TYPES);

interface CarSortOption extends FilterOption {
  sortBy: CarSortField;
  sortOrder: CarSortOrder;
}

export const SORT_OPTIONS: CarSortOption[] = [
  { value: 'createdAt_desc', labelAr: 'الأحدث', sortBy: 'createdAt', sortOrder: 'desc' },
  { value: 'price_asc', labelAr: 'السعر: الأقل', sortBy: 'price', sortOrder: 'asc' },
  { value: 'price_desc', labelAr: 'السعر: الأعلى', sortBy: 'price', sortOrder: 'desc' },
  { value: 'year_desc', labelAr: 'الأحدث سنة', sortBy: 'year', sortOrder: 'desc' },
  { value: 'mileage_asc', labelAr: 'أقل كيلومترات', sortBy: 'mileage', sortOrder: 'asc' },
  { value: 'viewCount_desc', labelAr: 'الأكثر مشاهدة', sortBy: 'viewCount', sortOrder: 'desc' },
];
