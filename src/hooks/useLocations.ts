import { useQuery } from '@tanstack/react-query'
import { locationsApi } from '../api/locations'

/** Oman's governorates, read once while the app is open. */
export const useGovernorates = () =>
  useQuery({ queryKey: ['locations', 'governorates'], queryFn: locationsApi.getGovernorates, staleTime: Infinity })

/** The wilayas of one governorate; none are read before it is known. */
export const useWilayas = (governorateId: number | undefined) =>
  useQuery({
    queryKey: ['locations', 'wilayas', governorateId],
    queryFn: () => (governorateId === undefined ? [] : locationsApi.getWilayas(governorateId)),
    enabled: governorateId !== undefined,
    staleTime: Infinity,
  })
