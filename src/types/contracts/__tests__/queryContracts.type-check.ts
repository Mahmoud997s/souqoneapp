/**
 * Compile-time checks, run by `tsc --noEmit` (there is nothing to execute here).
 * A list call that starts accepting any key again, through an index signature,
 * Record<string, unknown> or any, turns its entry into `true` and breaks the build.
 * So does a contract key that its allow-list forgets.
 */
import type { busesApi } from '../../../api/buses';
import type { equipmentApi } from '../../../api/equipment';
import type { listingsApi } from '../../../api/listings';
import type { partsApi } from '../../../api/parts';
import type { searchApi } from '../../../api/search';
import type { servicesApi } from '../../../api/services';
import type { publicProfileKeys } from '../../../hooks/public-profile/publicProfileKeys';
import type { useBuses, useInfiniteBuses } from '../../../hooks/useBuses';
import type { useCarListings, useInfiniteCarListings } from '../../../hooks/useCarListings';
import type { useEquipment, useEquipmentInfinite, useOperatorsInfinite } from '../../../hooks/useEquipment';
import type { useInfiniteParts } from '../../../hooks/useInfiniteParts';
import type { useInfiniteServices } from '../../../hooks/useInfiniteServices';
import type { useListings } from '../../../hooks/useListings';
import type { useParts } from '../../../hooks/useParts';
import type { useServices } from '../../../hooks/useServices';
import type { BUSES_QUERY_ALLOW_LIST, BusesQueryContract } from '../busesQuery';
import type { CARS_QUERY_ALLOWED_KEYS, CarsQuery } from '../carsQuery';
import type { EQUIPMENT_QUERY_ALLOW_LIST, EquipmentQueryContract } from '../equipmentQuery';
import type { OPERATORS_QUERY_ALLOW_LIST, OperatorsQueryContract } from '../operatorsQuery';
import type { PARTS_QUERY_ALLOW_LIST, PartsQueryContract } from '../partsQuery';
import type { SERVICES_QUERY_ALLOWED_KEYS, ServicesQuery } from '../servicesQuery';

type AcceptsAnyKey<Query> = string extends keyof NonNullable<Query> ? true : false;
type QueryOf<ListCall extends (...args: never[]) => unknown> = Parameters<ListCall>[0];
type KeysMissingFrom<List extends readonly string[], Query> = Exclude<keyof Query, List[number]>;

type ListCalls = {
  busesApi: typeof busesApi.getAll;
  equipmentApi: typeof equipmentApi.getAll;
  operatorsApi: typeof equipmentApi.getOperators;
  partsApi: typeof partsApi.getAll;
  listingsApi: typeof listingsApi.getAll;
  servicesApi: typeof servicesApi.getAll;
  searchApi: typeof searchApi.search;
  useBuses: typeof useBuses;
  useInfiniteBuses: typeof useInfiniteBuses;
  useEquipment: typeof useEquipment;
  useEquipmentInfinite: typeof useEquipmentInfinite;
  useOperatorsInfinite: typeof useOperatorsInfinite;
  useParts: typeof useParts;
  useInfiniteParts: typeof useInfiniteParts;
  useListings: typeof useListings;
  useCarListings: typeof useCarListings;
  useInfiniteCarListings: typeof useInfiniteCarListings;
  useServices: typeof useServices;
  useInfiniteServices: typeof useInfiniteServices;
};

export const listCallsAcceptingAnyKey: {
  [Name in keyof ListCalls as AcceptsAnyKey<QueryOf<ListCalls[Name]>> extends true ? Name : never]: never;
} = {};

export const publicProfileKeyAcceptsAnyKey: AcceptsAnyKey<Parameters<typeof publicProfileKeys.list>[2]> = false;

type KeysMissingFromAllowLists =
  | KeysMissingFrom<typeof BUSES_QUERY_ALLOW_LIST, BusesQueryContract>
  | KeysMissingFrom<typeof CARS_QUERY_ALLOWED_KEYS, CarsQuery>
  | KeysMissingFrom<typeof EQUIPMENT_QUERY_ALLOW_LIST, EquipmentQueryContract>
  | KeysMissingFrom<typeof OPERATORS_QUERY_ALLOW_LIST, OperatorsQueryContract>
  | KeysMissingFrom<typeof PARTS_QUERY_ALLOW_LIST, PartsQueryContract>
  | KeysMissingFrom<typeof SERVICES_QUERY_ALLOWED_KEYS, ServicesQuery>;

export const keysMissingFromAllowLists: Record<KeysMissingFromAllowLists, true> = {};
