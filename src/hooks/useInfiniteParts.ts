import { useInfiniteQuery } from '@tanstack/react-query';
import { partsApi } from '../api/parts';
import type { PartsQueryContract } from '../types/contracts/partsQuery';
import { mapPartToCard } from '../utils/mappers';
import { parseListEnvelope } from '../utils/parseListEnvelope';

export function useInfiniteParts(params?: PartsQueryContract) {
  const limit = params?.limit ?? 30;

  return useInfiniteQuery({
    queryKey: ['parts-infinite', params],
    queryFn: async ({ pageParam }) => {
      const res = await partsApi.getAll({ ...params, page: pageParam, limit });
      const { items, hasNextPage } = parseListEnvelope<object>(res.data);
      return {
        items: items.map(mapPartToCard),
        nextPage: hasNextPage ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
  });
}
