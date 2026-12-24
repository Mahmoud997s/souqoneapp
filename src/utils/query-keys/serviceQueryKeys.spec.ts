import { invalidateServiceListingQueries } from './serviceQueryKeys'
import type { QueryClient } from '@tanstack/react-query'

describe('serviceQueryKeys', () => {
  describe('invalidateServiceListingQueries', () => {
    let mockQueryClient: {
      invalidateQueries: jest.Mock
      removeQueries: jest.Mock
    }

    beforeEach(() => {
      mockQueryClient = {
        invalidateQueries: jest.fn().mockResolvedValue(undefined),
        removeQueries: jest.fn().mockResolvedValue(undefined),
      }
    })

    it('invalidates list queries when called without id', async () => {
      await invalidateServiceListingQueries(
        mockQueryClient as unknown as QueryClient
      )

      expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['services-infinite'],
      })
      expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['my-services'],
      })
      expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['my-listings'],
      })
      expect(mockQueryClient.removeQueries).not.toHaveBeenCalled()
    })

    it('invalidates detail queries when called with id and removeDetail is false', async () => {
      await invalidateServiceListingQueries(
        mockQueryClient as unknown as QueryClient,
        'srv-99'
      )

      expect(mockQueryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['service', 'srv-99'],
      })
      expect(mockQueryClient.removeQueries).not.toHaveBeenCalled()
    })

    it('removes detail queries when called with id and removeDetail is true', async () => {
      await invalidateServiceListingQueries(
        mockQueryClient as unknown as QueryClient,
        'srv-99',
        { removeDetail: true }
      )

      expect(mockQueryClient.removeQueries).toHaveBeenCalledWith({
        queryKey: ['service', 'srv-99'],
      })
    })
  })
})
