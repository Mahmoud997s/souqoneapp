import { useQuery } from '@tanstack/react-query'
import { partsApi } from '../api/parts'
import type { PartsQueryContract } from '../types/contracts/partsQuery'
import { mapPartToCard } from '../utils/mappers'
import { parseListEnvelope } from '../utils/parseListEnvelope'

export function useParts(params?: PartsQueryContract) {
  return useQuery({
    queryKey: ['parts', params],
    queryFn: async () => {
      const res = await partsApi.getAll(params)
      const { items } = parseListEnvelope(res.data)
      return items.map(mapPartToCard)
    },
  })
}

export function usePart(id: string) {
  return useQuery({
    queryKey: ['part', id],
    queryFn: async () => {
      const res = await partsApi.getById(id)
      return res.data
    },
    enabled: !!id,
  })
}
