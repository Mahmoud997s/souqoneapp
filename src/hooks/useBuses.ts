import { useQuery } from '@tanstack/react-query'
import { busesApi } from '../api/buses'
import { BusManufacturer } from '../types/bus.types'

export function useBusManufacturers() {
  return useQuery<BusManufacturer[]>({
    queryKey: ['bus-manufacturers'],
    queryFn: () => busesApi.getManufacturers(),
    staleTime: 60 * 60 * 1000,
  })
}
