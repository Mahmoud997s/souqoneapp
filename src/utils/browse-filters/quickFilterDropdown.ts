import { GovernorateRef } from '../../types/location.types';
import { PRICE_RANGES, SORT_OPTIONS, YEARS } from '../../constants/browseFilters';
import { BROWSE_BODY_TYPES } from '../../constants/cars';
import { BUS_TYPES } from '../../constants/buses';
import {
  SERVICE_TYPES,
  PROVIDER_TYPES,
  COMMON_SPECIALIZATIONS,
  getServiceSpecializationLabel,
} from '../../constants/services';
import type { BusSort } from '../../types/contracts/busesQuery';
import type { ServicesFilterState } from '../../types/filters.types';
import type { BusBrowseFilters } from './busesBrowseFilters';
import type { CarsFilterState } from './carsBrowseFilters';
import { QuickFilterOption } from '../../components/filters/QuickFilterModal';

export type QuickFilterVertical = 'cars' | 'buses' | 'services';

export type QuickFilterDropdownKind =
  | 'make'
  | 'city'
  | 'governorate'
  | 'year'
  | 'price'
  | 'type'
  | 'busType'
  | 'capacity'
  | 'sort'
  | 'serviceType'
  | 'specialization'
  | 'providerType';

export interface QuickFilterBrandItem {
  id?: string | number;
  name?: string;
  nameAr?: string | null;
  label?: string;
}

/** Every filter key this shared dropdown reads or writes, taken from the sections that use it. */
export type QuickFilterState = CarsFilterState &
  Pick<BusBrowseFilters, 'busType' | 'minCapacity' | 'capacityMin' | 'sort'> &
  Pick<ServicesFilterState, 'serviceType' | 'providerType' | 'specializations'>;

export const BUS_CAPACITIES = [
  { id: '10', value: 10, label: '+ 10 مقاعد' },
  { id: '15', value: 15, label: '+ 15 مقعد' },
  { id: '25', value: 25, label: '+ 25 مقعد' },
  { id: '30', value: 30, label: '+ 30 مقعد' },
  { id: '45', value: 45, label: '+ 45 مقعد' },
  { id: '50', value: 50, label: '+ 50 مقعد' },
] as const;

export const BUS_SORT_OPTIONS: ReadonlyArray<{ id: BusSort; label: string }> = [
  { id: 'newest', label: 'الأحدث أولاً' },
  { id: 'popular', label: 'الأكثر شيوعاً' },
  { id: 'price_asc', label: 'السعر: الأقل للأعلى' },
  { id: 'price_desc', label: 'السعر: الأعلى للأقل' },
];

const SERVICE_SPECIALIZATIONS_LIST: QuickFilterOption[] = Array.from(
  new Set(Object.values(COMMON_SPECIALIZATIONS).flat()),
).map((spec) => ({ id: spec, label: getServiceSpecializationLabel(spec) }));

export interface QuickFilterDropdownData {
  title: string;
  options: QuickFilterOption[];
  selectedId?: string;
}

export interface BuildQuickFilterDropdownParams {
  activeDropdown: QuickFilterDropdownKind | string | null;
  filters: QuickFilterState;
  vertical: QuickFilterVertical;
  brands?: QuickFilterBrandItem[];
  governorates?: GovernorateRef[];
}

export function getQuickFilterDropdownTitle(
  activeDropdown: QuickFilterDropdownKind | string | null,
): string {
  switch (activeDropdown) {
    case 'make':
      return 'اختر الماركة';
    case 'city':
    case 'governorate':
      return 'اختر المحافظة';
    case 'year':
      return 'سنة الصنع';
    case 'type':
      return 'الهيكل';
    case 'busType':
      return 'فئة الحافلة';
    case 'capacity':
      return 'سعة الحافلة';
    case 'serviceType':
      return 'نوع الخدمة';
    case 'specialization':
      return 'التخصص';
    case 'providerType':
      return 'نوع المزود';
    case 'sort':
      return 'الترتيب';
    case 'price':
      return 'نطاق السعر';
    default:
      return 'تصفية';
  }
}

function getBrandOptionId(item: QuickFilterBrandItem): string {
  return String(item.id ?? item.name ?? item.label ?? '');
}

export function buildQuickFilterDropdownData({
  activeDropdown,
  filters,
  vertical,
  brands = [],
  governorates = [],
}: BuildQuickFilterDropdownParams): QuickFilterDropdownData | null {
  if (!activeDropdown) return null;

  const title = getQuickFilterDropdownTitle(activeDropdown);

  switch (activeDropdown) {
    case 'make': {
      const options: QuickFilterOption[] = brands.map((item) => ({
        id: getBrandOptionId(item),
        label: item.nameAr || item.name || item.label || String(item.id ?? ''),
      }));
      const matched = brands.find(
        (item) =>
          (filters.makeId != null &&
            item.id != null &&
            String(filters.makeId) === String(item.id)) ||
          (filters.make != null && item.name != null && filters.make === item.name) ||
          (filters.make != null &&
            item.id != null &&
            filters.make === String(item.id)),
      );
      return {
        title,
        options,
        selectedId: matched ? getBrandOptionId(matched) : undefined,
      };
    }

    case 'city':
    case 'governorate': {
      const options: QuickFilterOption[] = governorates.map((g) => ({
        id: String(g.id),
        label: g.nameAr,
      }));
      const matched = governorates.find(
        (g) => filters.governorateId === g.id || filters.city === g.nameAr,
      );
      return {
        title,
        options,
        selectedId: matched ? String(matched.id) : undefined,
      };
    }

    case 'year': {
      const options: QuickFilterOption[] = YEARS.map((y) => ({
        id: String(y),
        label: String(y),
      }));
      return {
        title,
        options,
        selectedId:
          filters.yearMin != null ? String(filters.yearMin) : undefined,
      };
    }

    case 'price': {
      const options: QuickFilterOption[] = PRICE_RANGES.map((p) => ({
        id: p.id,
        label: p.label,
      }));
      const matched = PRICE_RANGES.find(
        (p) => filters.priceMax === (p.max ? String(p.max) : '9999999'),
      );
      return {
        title,
        options,
        selectedId: matched?.id,
      };
    }

    case 'type': {
      const options: QuickFilterOption[] = BROWSE_BODY_TYPES.map((t) => ({
        id: t.value,
        label: t.label,
      }));
      return { title, options, selectedId: filters.bodyType?.toUpperCase() };
    }

    case 'busType': {
      const options: QuickFilterOption[] = BUS_TYPES.map((t) => ({
        id: t.id,
        label: t.label,
      }));
      return {
        title,
        options,
        selectedId: filters.busType,
      };
    }

    case 'capacity': {
      const options: QuickFilterOption[] = BUS_CAPACITIES.map((c) => ({
        id: c.id,
        label: c.label,
      }));
      const matched = BUS_CAPACITIES.find(
        (c) =>
          filters.minCapacity === c.value ||
          filters.capacityMin === c.value,
      );
      return {
        title,
        options,
        selectedId: matched?.id,
      };
    }

    case 'serviceType': {
      const options: QuickFilterOption[] = SERVICE_TYPES.map((t) => ({
        id: t.id,
        label: t.label,
      }));
      return {
        title,
        options,
        selectedId: filters.serviceType,
      };
    }

    case 'specialization': {
      const matched = SERVICE_SPECIALIZATIONS_LIST.find((s) =>
        filters.specializations?.includes(s.id),
      );
      return {
        title,
        options: SERVICE_SPECIALIZATIONS_LIST,
        selectedId: matched?.id,
      };
    }

    case 'providerType': {
      const options: QuickFilterOption[] = PROVIDER_TYPES.map((p) => ({
        id: p.id,
        label: p.label,
      }));
      return {
        title,
        options,
        selectedId: filters.providerType,
      };
    }

    case 'sort': {
      if (vertical === 'buses') {
        return { title, options: [...BUS_SORT_OPTIONS], selectedId: filters.sort ?? 'newest' };
      }
      const matched = SORT_OPTIONS.find(
        (item) => filters.sortBy === item.sortBy && filters.sortOrder === item.sortOrder,
      );
      return {
        title,
        options: SORT_OPTIONS.map((item) => ({ id: item.id, label: item.label })),
        selectedId: matched?.id,
      };
    }

    default:
      return { title, options: [] };
  }
}

export interface ApplyQuickFilterDropdownParams<TFilters extends QuickFilterState> {
  activeDropdown: QuickFilterDropdownKind | string;
  optionId: string;
  filters: TFilters;
  vertical: QuickFilterVertical;
  brands?: QuickFilterBrandItem[];
  governorates?: GovernorateRef[];
}

export function applyQuickFilterDropdownSelection<TFilters extends QuickFilterState>({
  activeDropdown,
  optionId,
  filters,
  vertical,
  brands = [],
  governorates = [],
}: ApplyQuickFilterDropdownParams<TFilters>): TFilters {
  const mergePatch = (patch: QuickFilterState): TFilters => ({ ...filters, ...patch });

  switch (activeDropdown) {
    case 'make': {
      const item = brands.find((b) => getBrandOptionId(b) === optionId);
      if (!item) return filters;

      const makeId = item.id ? String(item.id) : undefined;
      const makePatch: QuickFilterState = { makeId, make: item.name || makeId };
      const isNewCarMake = vertical === 'cars' && makeId !== filters.makeId;
      return mergePatch(
        isNewCarMake
          ? { ...makePatch, modelId: undefined, model: undefined, trim: undefined }
          : makePatch,
      );
    }

    case 'city':
    case 'governorate': {
      const gov = governorates.find((g) => String(g.id) === optionId);
      if (!gov) return filters;
      return mergePatch({
        governorateId: gov.id,
        governorate: gov.nameAr,
        city: gov.nameAr,
        wilayaId: undefined,
      });
    }

    case 'year':
      return mergePatch({ yearMin: optionId, yearMax: optionId });

    case 'price': {
      const range = PRICE_RANGES.find((p) => p.id === optionId);
      if (!range) return filters;
      return mergePatch({
        priceMin: String(range.min),
        priceMax: range.max ? String(range.max) : '9999999',
      });
    }

    case 'type':
      return mergePatch({ bodyType: optionId.toUpperCase() });

    case 'busType':
      return mergePatch({ busType: optionId });

    case 'capacity': {
      const cap = BUS_CAPACITIES.find((c) => c.id === optionId);
      if (!cap) return filters;
      return mergePatch({
        minCapacity: cap.value,
        capacityMin: cap.value,
      });
    }

    case 'serviceType':
      return mergePatch({ serviceType: optionId });

    case 'specialization':
      return mergePatch({ specializations: [optionId] });

    case 'providerType':
      return mergePatch({ providerType: optionId });

    case 'sort': {
      if (vertical === 'buses') {
        const busSort = BUS_SORT_OPTIONS.find((s) => s.id === optionId);
        return busSort ? mergePatch({ sort: busSort.id }) : filters;
      }
      const item = SORT_OPTIONS.find((s) => s.id === optionId);
      if (!item) return filters;
      return mergePatch({ sortBy: item.sortBy, sortOrder: item.sortOrder });
    }

    default:
      return filters;
  }
}
