import { useInfiniteQuery } from '@tanstack/react-query';
import { servicesApi } from '../api/services';
import type { ServicesQuery } from '../types/contracts/servicesQuery';
import { mapServiceToCard } from '../utils/mappers';
import { parseListEnvelope } from '../utils/parseListEnvelope';

export function useInfiniteServices(params?: ServicesQuery) {
  const limit = Number(params?.limit) || 30;

  return useInfiniteQuery({
    queryKey: ['services-infinite', params],
    queryFn: async ({ pageParam }) => {
      const res = await servicesApi.getAll({ ...params, page: pageParam, limit });
      const { items, hasNextPage } = parseListEnvelope<object>(res.data);
      return {
        items: items.map(mapServiceToCard),
        nextPage: hasNextPage ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
  });
}
