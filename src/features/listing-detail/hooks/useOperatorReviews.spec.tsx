import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useOperatorReviews } from './useOperatorReviews'
import { reviewsApi } from '../../../api/reviews'

jest.mock('../../../api/reviews', () => ({ reviewsApi: { getByEntity: jest.fn() } }))

async function readReviews() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result } = await renderHook(() => useOperatorReviews('op-1'), { wrapper })
  return result
}

const review = { id: 'rev-1', rating: 5, comment: 'ممتاز', reviewerId: 'u-1', createdAt: '2026-10-01' }

describe('the written reviews of an operator', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['a plain list', [review]],
    ['a list inside items', { items: [review] }],
  ])('reads %s', async (_shape, data) => {
    jest.mocked(reviewsApi.getByEntity).mockResolvedValue({ data } as never)

    const result = await readReviews()

    await waitFor(() => expect(result.current.reviews).toEqual([review]))
    expect(reviewsApi.getByEntity).toHaveBeenCalledWith('op-1', 'OPERATOR_LISTING')
    expect(result.current.isError).toBe(false)
  })

  it.each([
    ['the request fails', () => Promise.reject(new Error('Network offline'))],
    ['the answer is not a list', () => Promise.resolve({ data: { corrupt: true } })],
  ])('says the read failed when %s, with no reviews to show', async (_case, answer) => {
    jest.mocked(reviewsApi.getByEntity).mockImplementation(answer as never)

    const result = await readReviews()

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.reviews).toEqual([])
  })
})
