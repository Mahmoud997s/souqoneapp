import type { Ionicons } from '@expo/vector-icons';
import type { CarSortField, CarSortOrder } from '../types/contracts/carsQuery';

export type CarsDropdownFilterId = 'make' | 'price' | 'year' | 'city' | 'type' | 'sort';

export interface DropdownFilterConfig {
  id: CarsDropdownFilterId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const DROPDOWN_FILTERS: readonly DropdownFilterConfig[] = [
  { id: 'make', label: 'الماركة', icon: 'car-sport-outline' },
  { id: 'price', label: 'السعر', icon: 'wallet-outline' },
  { id: 'year', label: 'سنة الصنع', icon: 'calendar-outline' },
  { id: 'city', label: 'المدينة', icon: 'location-outline' },
  { id: 'type', label: 'الشكل', icon: 'car-outline' },
  { id: 'sort', label: 'الترتيب', icon: 'swap-vertical-outline' },
];

export const SORT_OPTIONS: Array<{
  id: string;
  label: string;
  sortBy: CarSortField;
  sortOrder: CarSortOrder;
}> = [
  { id: 'createdAt_desc', label: 'الأحدث أولاً', sortBy: 'createdAt', sortOrder: 'desc' },
  { id: 'price_asc', label: 'الأقل سعراً', sortBy: 'price', sortOrder: 'asc' },
  { id: 'price_desc', label: 'الأعلى سعراً', sortBy: 'price', sortOrder: 'desc' },
  { id: 'year_desc', label: 'سنة الصنع الأحدث', sortBy: 'year', sortOrder: 'desc' },
];

export const PRICE_RANGES = [
  { id: 'p1', label: 'أقل من 1,000 ر.ع', min: 0, max: 1000 },
  { id: 'p2', label: '1,000 - 3,000 ر.ع', min: 1000, max: 3000 },
  { id: 'p3', label: '3,000 - 6,000 ر.ع', min: 3000, max: 6000 },
  { id: 'p4', label: '6,000 - 10,000 ر.ع', min: 6000, max: 10000 },
  { id: 'p5', label: '10,000 - 15,000 ر.ع', min: 10000, max: 15000 },
  { id: 'p6', label: 'أكثر من 15,000 ر.ع', min: 15000, max: null },
];

import { getMaxListingYear } from '../utils/listingYear';

export const YEARS = Array.from({ length: 35 }, (_, i) => getMaxListingYear() - i);
