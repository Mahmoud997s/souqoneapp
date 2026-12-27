import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { equipmentApi } from '../../api/equipment'
import type { OperatorDetailApi } from '../../types/operatorDetailApi.types'
import type { OperatorListing } from '../../types/equipment.types'
import { invalidateOperatorListingQueries, operatorQueryKeys } from '../query-keys/operatorQueryKeys'

/**
 * Switches an operator's "available for work" status. The operator's detail and the owner's
 * operator list show the new value at once; a refused request puts the previous rows back and
 * rethrows. After success the operator caches (browse, search, my listings) are refreshed.
 */
export async function setOperatorAvailability(
  queryClient: QueryClient,
  id: string,
  isAvailableForWork: boolean
): Promise<void> {
  const detailKey = operatorQueryKeys.detailPrefix(id)
  const myOperatorsKey = operatorQueryKeys.myOperators()
  await Promise.all([
    queryClient.cancelQueries({ queryKey: detailKey }),
    queryClient.cancelQueries({ queryKey: myOperatorsKey }),
  ])

  const previous: Array<[QueryKey, unknown]> = [
    ...queryClient.getQueriesData<OperatorDetailApi>({ queryKey: detailKey }),
    ...queryClient.getQueriesData<OperatorListing[]>({ queryKey: myOperatorsKey }),
  ]
  queryClient.setQueriesData<OperatorDetailApi>({ queryKey: detailKey }, (row) =>
    row ? { ...row, isAvailableForWork } : row
  )
  queryClient.setQueriesData<OperatorListing[]>({ queryKey: myOperatorsKey }, (rows) =>
    rows?.map((row) => (row.id === id ? { ...row, isAvailableForWork } : row))
  )

  try {
    await equipmentApi.setOperatorAvailability(id, isAvailableForWork)
  } catch (err: unknown) {
    for (const [queryKey, data] of previous) queryClient.setQueryData(queryKey, data)
    throw err
  }
  await invalidateOperatorListingQueries(queryClient, id)
}
