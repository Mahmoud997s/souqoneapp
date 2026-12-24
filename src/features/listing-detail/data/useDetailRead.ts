import { useMemo } from 'react'
import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { getDetailErrorKind, type DetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'

export type DetailReadState = 'loading' | 'ready' | 'notFound' | 'offline' | 'error'

export interface DetailRead<Raw, Vm> {
  state: DetailReadState
  /** The ad as the screen reads it, and as the server sent it. Both only in the 'ready' state. */
  vm?: Vm
  raw?: Raw
  error: unknown | null
  errorKind: DetailErrorKind
  /** The last read failed and the page shows what was read before. */
  isRefetchError: boolean
  refetch: () => Promise<unknown>
}

/** Asks the server for one ad. */
export type DetailLoad<Raw> = (id: string, request: { timeout: number; signal: AbortSignal }) => Promise<Raw>

export interface DetailSource<Raw, Vm> {
  queryKey: readonly unknown[]
  load: DetailLoad<Raw>
  /** Keep it stable: the ad is mapped again whenever it changes. */
  map: (raw: Raw) => Vm
}

const TIMEOUT_MS = 15_000
const FRESH_FOR_MS = 2 * 60 * 1000

function stateOf(hasId: boolean, errorKind: DetailErrorKind, query: UseQueryResult<unknown, unknown>): DetailReadState {
  if (!hasId) return 'error'
  // A deleted or hidden ad is gone, even while an earlier answer is still held.
  if (errorKind === 'notFound') return 'notFound'
  if (query.data) return 'ready'
  if (!query.isError) return 'loading'
  return errorKind === 'offline' ? 'offline' : 'error'
}

/** Reads one ad of any section and says how that went. */
export function useDetailRead<Raw, Vm>(id: string | undefined | null, { queryKey, load, map }: DetailSource<Raw, Vm>): DetailRead<Raw, Vm> {
  const queryClient = useQueryClient()
  const isRetryOff = queryClient.getDefaultOptions().queries?.retry === false

  const query = useQuery<Raw, unknown>({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!id) throw new Error('Listing ID is required')
      return load(id, { timeout: TIMEOUT_MS, signal })
    },
    enabled: Boolean(id),
    staleTime: FRESH_FOR_MS,
    retry: isRetryOff ? false : 1,
  })

  // Mapped once per answer: the page's cards are drawn again only when the ad changes.
  const mapped = useMemo(() => (query.data ? map(query.data) : undefined), [query.data, map])
  const errorKind = getDetailErrorKind(query.error)
  const state = stateOf(Boolean(id), errorKind, query)
  const isReady = state === 'ready'

  return {
    state,
    vm: isReady ? mapped : undefined,
    raw: isReady ? query.data : undefined,
    error: query.error ?? null,
    errorKind,
    isRefetchError: Boolean(query.data) && query.isRefetchError,
    refetch: query.refetch,
  }
}
