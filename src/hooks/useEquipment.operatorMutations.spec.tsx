import React from 'react'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useCreateOperator, useUpdateOperator } from './useEquipment'

jest.mock('../api/equipment', () => ({
  equipmentApi: {
    createOperator: jest.fn().mockResolvedValue({ data: { id: 'op-1' } }),
    updateOperator: jest.fn().mockResolvedValue({ data: { id: 'op-1' } }),
  },
}))

const LISTS = [['operators-infinite'], ['my-operators'], ['search-results', 'x'], ['search-autocomplete', 'x']]
const DETAIL = ['operator-detail', 'op-1', 'auth']

describe('an operator card that was just saved', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } })
    for (const key of [...LISTS, DETAIL]) queryClient.setQueryData(key, [])
  })
  afterEach(() => queryClient.clear())

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const reloaded = (key: string[]) => queryClient.getQueryState(key)?.isInvalidated

  it('a new card makes the lists and search reload', async () => {
    const { result } = await renderHook(() => useCreateOperator(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ title: 'مشغل حفار' })
    })
    expect(LISTS.map(reloaded)).toEqual(LISTS.map(() => true))
  })

  it('an edited card also makes its detail reload', async () => {
    const { result } = await renderHook(() => useUpdateOperator(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ id: 'op-1', data: { title: 'مشغل لودر' } })
    })
    expect([...LISTS, DETAIL].map(reloaded)).toEqual([...LISTS, DETAIL].map(() => true))
  })
})
