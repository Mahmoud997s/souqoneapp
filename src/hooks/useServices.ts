import { useQuery, useQueryClient } from '@tanstack/react-query'
import { servicesApi } from '../api/services'

export function useService(id: string) {
  const queryClient = useQueryClient()
  const disableRetry = queryClient.getDefaultOptions().queries?.retry === false

  return useQuery({
    queryKey: ['service', id],
    queryFn: async ({ signal }) => {
      const res = await servicesApi.getById(id, { timeout: 15_000, signal })
      return res.data
    },
    enabled: !!id,
    retry: disableRetry ? false : 1,
  })
}
