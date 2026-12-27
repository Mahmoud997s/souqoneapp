import React from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useDetailRead } from './useDetailRead'

const failWith = (status?: number) =>
  Object.assign(new Error(status ? 'failed' : 'Network Error'), {
    isAxiosError: true,
    response: status ? { status } : undefined,
  })

const titleOf = (raw: { title: string }) => raw.title

async function readThenFail(failure: Error) {
  const load = jest.fn().mockResolvedValueOnce({ title: 'حافلة' }).mockRejectedValue(failure)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const { result } = await renderHook(() => useDetailRead('1', { queryKey: ['ad', '1'], load, map: titleOf }), { wrapper })
  await waitFor(() => expect(result.current.vm).toBe('حافلة'))
  await act(async () => {
    await result.current.refetch()
  })
  return result
}

describe('useDetailRead, when a second read fails', () => {
  it('lets go of the ad that the server no longer has', async () => {
    const result = await readThenFail(failWith(404))
    await waitFor(() => expect(result.current.state).toBe('notFound'))
    expect(result.current.vm).toBeUndefined()
    expect(result.current.raw).toBeUndefined()
  })

  it.each([
    ['the network is down', failWith()],
    ['the server failed', failWith(500)],
  ])('keeps the ad it has read when %s', async (_why, failure) => {
    const result = await readThenFail(failure)
    await waitFor(() => expect(result.current.isRefetchError).toBe(true))
    expect(result.current.state).toBe('ready')
    expect(result.current.vm).toBe('حافلة')
  })
})
