import { GovernorateRef } from '../../types/location.types';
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
import { QuickFilterOption } from '../../components/filters/QuickFilterModal';

export type QuickFilterDropdownKind =
  | 'make'
  | 'city'
  | 'governorate'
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
export type QuickFilterState = Pick<
  BusBrowseFilters,
  'make' | 'governorateId' | 'governorate' | 'city' | 'wilayaId' | 'busType' | 'minCapacity' | 'capacityMin' | 'sort'
> &
  Pick<ServicesFilterState, 'serviceType' | 'providerType' | 'specializations'> & { makeId?: string };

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

    case 'sort':
      return { title, options: [...BUS_SORT_OPTIONS], selectedId: filters.sort ?? 'newest' };

    default:
      return { title, options: [] };
  }
}

export interface ApplyQuickFilterDropdownParams<TFilters extends QuickFilterState> {
  activeDropdown: QuickFilterDropdownKind | string;
  optionId: string;
  filters: TFilters;
  brands?: QuickFilterBrandItem[];
  governorates?: GovernorateRef[];
}

export function applyQuickFilterDropdownSelection<TFilters extends QuickFilterState>({
  activeDropdown,
  optionId,
  filters,
  brands = [],
  governorates = [],
}: ApplyQuickFilterDropdownParams<TFilters>): TFilters {
  const mergePatch = (patch: QuickFilterState): TFilters => ({ ...filters, ...patch });

  switch (activeDropdown) {
    case 'make': {
      const item = brands.find((b) => getBrandOptionId(b) === optionId);
      if (!item) return filters;

      const makeId = item.id ? String(item.id) : undefined;
      return mergePatch({ makeId, make: item.name || makeId });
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
      const busSort = BUS_SORT_OPTIONS.find((s) => s.id === optionId);
      return busSort ? mergePatch({ sort: busSort.id }) : filters;
    }

    default:
      return filters;
  }
}
