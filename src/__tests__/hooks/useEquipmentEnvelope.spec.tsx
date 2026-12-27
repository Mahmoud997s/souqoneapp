import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { equipmentApi } from '../../api/equipment'
import { useMyOperators } from '../../hooks/useEquipment'
import { ListContractError } from '../../utils/parseListEnvelope'

jest.mock('../../api/equipment', () => ({
  equipmentApi: {
    getMyOperators: jest.fn(),
  },
}))

const mockedGetMyOperators = jest.mocked(equipmentApi.getMyOperators)

let queryClient: QueryClient

function createWrapper() {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('Equipment Hooks with S1 parseListEnvelope Contract (D-264)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    queryClient?.clear()
  })

  describe('useMyOperators contract', () => {
    it('accepts direct array for useMyOperators and rejects empty object', async () => {
      mockedGetMyOperators.mockResolvedValueOnce({
        data: [{ id: 'my-op-1', title: 'مشغل كرين' }],
      } as never)

      const { result } = await renderHook(() => useMyOperators(true), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(result.current.data).toHaveLength(1)

      mockedGetMyOperators.mockResolvedValueOnce({
        data: {},
      } as never)

      const queryClient2 = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      const { result: errResult } = await renderHook(() => useMyOperators(true), {
        wrapper: ({ children }: { children: React.ReactNode }) => (
          <QueryClientProvider client={queryClient2}>{children}</QueryClientProvider>
        ),
      })

      await waitFor(() => expect(errResult.current.isError).toBe(true))
      expect(errResult.current.error).toBeInstanceOf(ListContractError)
      queryClient2.clear()
    })
  })
})
