import React from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { servicesApi } from '../../../api/services'
import { useListingOwnerStatusActions } from './useListingOwnerStatusActions'
import { useServiceDetail } from '../data/useServiceDetail'

jest.mock('../../../api/services', () => ({ servicesApi: { getById: jest.fn(), archive: jest.fn() } }))

const conflict = Object.assign(new Error('version conflict'), { isAxiosError: true, response: { status: 409 } })

describe('the owner of a service, when the server holds a newer version', () => {
  it('reads the service again, so that the page shows what the server holds', async () => {
    const service = { id: 'srv-1', title: 'ورشة', status: 'ACTIVE', version: 2, createdAt: '2026-10-01T00:00:00.000Z' }
    jest.mocked(servicesApi.getById).mockResolvedValue({ data: service } as never)
    jest.mocked(servicesApi.archive).mockRejectedValue(conflict)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
    const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    const { result } = await renderHook(
      () => {
        const read = useServiceDetail('srv-1')
        return useListingOwnerStatusActions('service', read.vm)
      },
      { wrapper },
    )
    await waitFor(() => expect(result.current.actions.map(({ id }) => id)).toContain('archive'))

    await act(async () => {
      await result.current.run('archive').catch(() => {})
    })

    await waitFor(() => expect(servicesApi.getById).toHaveBeenCalledTimes(2))
  })
})
