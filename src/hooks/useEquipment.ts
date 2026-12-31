import { useQuery } from '@tanstack/react-query'
import { equipmentApi } from '../api/equipment'
import { mapOperatorToCard } from '../utils/mappers'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { OperatorListing } from '../types/equipment.types'
import type { OperatorsQueryContract } from '../types/contracts/operatorsQuery'

// Operators Queries
export function useMyOperators(enabled = true) {
  return useQuery({
    queryKey: ['my-operators'],
    queryFn: async () => {
      const res = await equipmentApi.getMyOperators()
      const { items } = parseListEnvelope<OperatorListing>(res.data)
      return items
    },
    enabled,
  })
}
