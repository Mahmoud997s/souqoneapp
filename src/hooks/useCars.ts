import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { carsApi, CarBrand, CarModelItem, CarTrimItem } from '../api/cars';

export function useBrands(popular?: boolean) {
  return useQuery<CarBrand[]>({
    queryKey: ['car-brands', popular],
    queryFn: () => carsApi.getBrands(popular),
    staleTime: 60 * 60 * 1000, // 1 hour
  });
}

const modelsQuery = (brandId: string) => ({
  queryKey: ['car-models', brandId],
  queryFn: () => carsApi.getModels(brandId),
  enabled: !!brandId,
  staleTime: 60 * 60 * 1000, // 1 hour
});

export function useCarModels(brandId: string) {
  return useQuery<CarModelItem[]>(modelsQuery(brandId));
}

/** Two brands may name a model alike; the form keeps names, so it is offered once. */
const mergeModels = (results: UseQueryResult<CarModelItem[]>[]) => ({
  data: [...new Map(results.flatMap((result) => result.data ?? []).map((model) => [model.name, model])).values()],
  isFetching: results.some((result) => result.isFetching),
  isError: results.length > 0 && results.every((result) => result.isError),
  /** Some brands' models are here and others could not be read. */
  isPartial: results.some((result) => result.isError) && !results.every((result) => result.isError),
  refetch: () => Promise.all(results.filter((result) => result.isError).map((result) => result.refetch())),
});

/** The models of several brands, as one list. */
export function useModelsOfBrands(brandIds: readonly string[]) {
  return useQueries({ queries: brandIds.map(modelsQuery), combine: mergeModels });
}

export function useCarTrims(modelId: string) {
  return useQuery<CarTrimItem[]>({
    queryKey: ['car-trims', modelId],
    queryFn: () => carsApi.getTrims(modelId),
    enabled: !!modelId,
    staleTime: 60 * 60 * 1000, // 1 hour
  });
}
