import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CarListingStatusAction } from '../../types/ownerActions.types'
import { listingsApi } from '../../api/listings'
import { showInHome } from '../../utils/listing-status/ownerStatusCommands'
import { invalidateCarListingQueries } from '../../utils/listing-detail/queryKeys'

export interface ChangeCarListingStatusParams {
  id: string
  action: CarListingStatusAction
  version: number
}

/**
 * Mutation hook for changing a car listing's status ('submit' | 'mark-sold' | 'archive' | 'restore').
 * On success, automatically invalidates both the detail query and all affected list queries
 * via invalidateCarListingQueries.
 */
export function useChangeCarListingStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, action, version }: ChangeCarListingStatusParams) => {
      const res = await listingsApi.updateStatus(id, action, version)
      return res.data
    },
    onSuccess: async (_data, variables) => {
      showInHome('car', variables.id, variables.action === 'submit' || variables.action === 'restore')
      await invalidateCarListingQueries(queryClient, variables.id)
    },
  })
}
