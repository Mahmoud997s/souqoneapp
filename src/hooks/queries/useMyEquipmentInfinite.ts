import { useInfiniteQuery } from '@tanstack/react-query'
import { equipmentApi } from '../../api/equipment'
import { EquipmentListing } from '../../types/equipment.types'
import { PaginatedResult } from '../../types/my-listings.types'
import { equipmentQueryKeys } from '../../utils/listing-detail/equipmentQueryKeys'

export function useMyEquipmentInfinite() {
  return useInfiniteQuery({
    queryKey: equipmentQueryKeys.myEquipment(),
    queryFn: async ({ pageParam = 1 }) => {
      const res = await equipmentApi.getMy({ page: pageParam as number, limit: 20 })
      return res.data
    },
    getNextPageParam: (lastPage: PaginatedResult<EquipmentListing>) => {
      const meta = lastPage?.meta
      if (meta && typeof meta.page === 'number' && typeof meta.totalPages === 'number') {
        return meta.page < meta.totalPages ? meta.page + 1 : undefined
      }
      return undefined
    },
    initialPageParam: 1,
  })
}
