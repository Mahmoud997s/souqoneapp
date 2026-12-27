import { GovernorateRef } from '../../types/location.types';
import {
  SERVICE_TYPES,
  PROVIDER_TYPES,
  COMMON_SPECIALIZATIONS,
  getServiceSpecializationLabel,
} from '../../constants/services';
import type { ServicesFilterState } from '../../types/filters.types';
import { QuickFilterOption } from '../../components/filters/QuickFilterModal';

export type QuickFilterDropdownKind =
  | 'city'
  | 'serviceType'
  | 'specialization'
  | 'providerType';

/** Every filter key this dropdown reads or writes. */
export type QuickFilterState = Pick<
  ServicesFilterState,
  'governorateId' | 'governorate' | 'city' | 'wilayaId' | 'serviceType' | 'providerType' | 'specializations'
>;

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
  governorates?: GovernorateRef[];
}

export function getQuickFilterDropdownTitle(
  activeDropdown: QuickFilterDropdownKind | string | null,
): string {
  switch (activeDropdown) {
    case 'city':
      return 'اختر المحافظة';
    case 'serviceType':
      return 'نوع الخدمة';
    case 'specialization':
      return 'التخصص';
    case 'providerType':
      return 'نوع المزود';
    default:
      return 'تصفية';
  }
}

export function buildQuickFilterDropdownData({
  activeDropdown,
  filters,
  governorates = [],
}: BuildQuickFilterDropdownParams): QuickFilterDropdownData | null {
  if (!activeDropdown) return null;

  const title = getQuickFilterDropdownTitle(activeDropdown);

  switch (activeDropdown) {
    case 'city': {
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

    default:
      return { title, options: [] };
  }
}

export interface ApplyQuickFilterDropdownParams<TFilters extends QuickFilterState> {
  activeDropdown: QuickFilterDropdownKind | string;
  optionId: string;
  filters: TFilters;
  governorates?: GovernorateRef[];
}

export function applyQuickFilterDropdownSelection<TFilters extends QuickFilterState>({
  activeDropdown,
  optionId,
  filters,
  governorates = [],
}: ApplyQuickFilterDropdownParams<TFilters>): TFilters {
  const mergePatch = (patch: QuickFilterState): TFilters => ({ ...filters, ...patch });

  switch (activeDropdown) {
    case 'city': {
      const gov = governorates.find((g) => String(g.id) === optionId);
      if (!gov) return filters;
      return mergePatch({
        governorateId: gov.id,
        governorate: gov.nameAr,
        city: gov.nameAr,
        wilayaId: undefined,
      });
    }

    case 'serviceType':
      return mergePatch({ serviceType: optionId });

    case 'specialization':
      return mergePatch({ specializations: [optionId] });

    case 'providerType':
      return mergePatch({ providerType: optionId });

    default:
      return filters;
  }
}
