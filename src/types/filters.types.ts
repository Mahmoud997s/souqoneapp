export interface FilterState {
  dealType?: string;
  sortBy?: string;
  sortOrder?: string;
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
  fuelType?: string;
}

export interface PartsFilterState {
  category?: string;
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
  sortBy?: string;
  sortOrder?: string;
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
  sortBy?: string;
  sortOrder?: string;
}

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
  sortBy?: string;
}
