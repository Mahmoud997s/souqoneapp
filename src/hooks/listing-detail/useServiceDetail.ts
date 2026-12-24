import { useMemo } from 'react'
import { useService } from '../useServices'
import type { ServiceDetailResponse } from '../../types/serviceDetailResponse.types'
import type { ServiceDetailViewModel } from '../../types/serviceDetailViewModel.types'
import { mapServiceDetailViewModel } from '../../utils/listing-detail/mapServiceDetail'
import { getDetailErrorKind, DetailErrorKind } from '../../utils/listing-detail/getDetailErrorKind'

export type ServiceDetailState =
  | 'loading'
  | 'ready'
  | 'notFound'
  | 'offline'
  | 'error'

export interface UseServiceDetailResult {
  state: ServiceDetailState
  vm?: ServiceDetailViewModel
  raw?: ServiceDetailResponse
  error: unknown | null
  errorKind: DetailErrorKind
  isRefetchError: boolean
  refetch: () => Promise<unknown>
}

/**
 * Custom hook managing fetch, error classification, and ViewModel transformation
 * for the Car Service Detail screen.
 */
export function useServiceDetail(
  id: string | undefined | null,
  options?: { now?: Date }
): UseServiceDetailResult {
  const query = useService(id ?? '')
  // Mapped once per answer: the page's cards are drawn again only when the ad changes.
  const mapped = useMemo(
    () => (query.data ? mapServiceDetailViewModel(query.data, options?.now) : undefined),
    [query.data, options?.now],
  )
  const errorKind = getDetailErrorKind(query.error)
  const isRefetchError = Boolean(query.data) && Boolean(query.isRefetchError)

  let state: ServiceDetailState = 'loading'
  let vm: ServiceDetailViewModel | undefined
  let raw: ServiceDetailResponse | undefined

  if (!id) {
    state = 'error'
  } else if (query.data) {
    state = 'ready'
    raw = query.data
    vm = mapped
  } else if (query.isLoading) {
    state = 'loading'
  } else if (query.isError) {
    if (errorKind === 'notFound') {
      state = 'notFound'
    } else if (errorKind === 'offline') {
      state = 'offline'
    } else {
      state = 'error'
    }
  }

  return {
    state,
    vm,
    raw,
    error: query.error ?? null,
    errorKind,
    isRefetchError,
    refetch: query.refetch,
  }
}
