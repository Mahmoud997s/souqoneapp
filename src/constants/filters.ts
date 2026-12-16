import {
  BROWSE_BODY_TYPES as CAR_BROWSE_BODY_TYPES,
  TRANSMISSION_TYPES as CAR_TRANSMISSION_TYPES,
  CONDITION_TYPES as CAR_CONDITION_TYPES,
  FUEL_TYPES as CAR_FUEL_TYPES,
  CAR_LISTING_TYPES,
} from './cars';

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

export const CAR_DEAL_TYPE_OPTIONS: FilterOption[] = toFilterOptions(CAR_LISTING_TYPES);

export const SORT_OPTIONS: FilterOption[] = [
  { value: 'createdAt_desc', labelAr: 'الأحدث' },
  { value: 'price_asc',      labelAr: 'السعر: الأقل' },
  { value: 'price_desc',     labelAr: 'السعر: الأعلى' },
  { value: 'year_desc',      labelAr: 'الأحدث سنة' },
  { value: 'mileage_asc',    labelAr: 'أقل كيلومترات' },
  { value: 'viewCount_desc', labelAr: 'الأكثر مشاهدة' },
];
