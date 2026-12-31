import { useQuery } from '@tanstack/react-query'
import { busesApi } from '../api/buses'
import { BusManufacturer, BusModel } from '../types/bus.types'

export function useBusManufacturers() {
  return useQuery<BusManufacturer[]>({
    queryKey: ['bus-manufacturers'],
    queryFn: () => busesApi.getManufacturers(),
    staleTime: 60 * 60 * 1000,
  })
}

export function useBusModels(manufacturerId: string) {
  return useQuery<BusModel[]>({
    queryKey: ['bus-models', manufacturerId],
    queryFn: () => busesApi.getModels(manufacturerId),
    enabled: !!manufacturerId,
    staleTime: 60 * 60 * 1000,
  })
}
