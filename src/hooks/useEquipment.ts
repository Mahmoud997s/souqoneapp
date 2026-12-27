import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { equipmentApi } from '../api/equipment'
import { mapOperatorToCard } from '../utils/mappers'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { OperatorListing } from '../types/equipment.types'
import { EquipmentCreatePayload, EquipmentUpdatePayload, EquipmentStatusUpdatePayload } from '../api/equipment'
import type { OperatorsQueryContract } from '../types/contracts/operatorsQuery'
import { invalidateOperatorListingQueries } from '../utils/query-keys/operatorQueryKeys'

// Operators Queries
export function useOperatorItem(id: string) {
  return useQuery({
    queryKey: ['operator-item', id],
    queryFn: async () => {
      const res = await equipmentApi.getOperatorById(id)
      return res.data
    },
    enabled: !!id,
  })
}

// Equipment Mutations
export function useCreateEquipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: EquipmentCreatePayload) => equipmentApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment-infinite'] })
    },
  })
}

export function useUpdateEquipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: EquipmentUpdatePayload | EquipmentStatusUpdatePayload }) => equipmentApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['equipment-infinite'] })
      queryClient.invalidateQueries({ queryKey: ['equipment-item', id] })
    },
  })
}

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

// Operator Mutations
export function useCreateOperator() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<OperatorListing>) => equipmentApi.createOperator(data),
    onSuccess: () => {
      void invalidateOperatorListingQueries(queryClient)
    },
  })
}

export function useUpdateOperator() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<OperatorListing> }) => equipmentApi.updateOperator(id, data),
    onSuccess: (_, { id }) => {
      void invalidateOperatorListingQueries(queryClient, id)
    },
  })
}
