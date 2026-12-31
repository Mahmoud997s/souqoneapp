import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { router, Stack, type Href } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { ListingStates } from '../../../components/states/ListingStates'
import { useAuthStore } from '../../../store/authStore'
import { getDetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import { extractListingOwnerId } from '../../../utils/isOwnListing'

interface EditGateProps<T> {
  id: string
  /** Names the request, so each section's ads are asked for apart. */
  section: string
  fetch: (id: string) => Promise<T>
  /** Opens the edit on the ad that came. */
  open: (listing: T) => void
  /** Whether that edit is open; the page is shown from then on. */
  isOpen: boolean
  /** Where leaving goes when there is nothing to go back to. */
  fallbackHref: Href
  children: React.ReactNode
}

export const leaveTo = (fallbackHref: Href) => () => {
  if (router.canGoBack()) router.back()
  else router.replace(fallbackHref)
}

/** Which failure page says why a request did not come back. */
export function failureKindOf(error: unknown) {
  const kind = getDetailErrorKind(error)
  return kind === 'offline' || kind === 'timeout' || kind === 'serverError' ? kind : 'error'
}

/** Reads the ad once, and shows the edit only to its owner. */
export function EditGate<T>({ id, section, fetch, open, isOpen, fallbackHref, children }: EditGateProps<T>) {
  const viewerId = useAuthStore((state) => state.user?.id)
  const { data, error, refetch } = useQuery({
    queryKey: ['listing-edit', section, id],
    queryFn: () => fetch(id),
    enabled: id !== '',
    // The edit keeps what it opened with: nothing may replace it under the person's hands.
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  })
  const ownerId = data ? extractListingOwnerId(data) : null
  const isForbidden = ownerId !== null && ownerId !== viewerId

  useEffect(() => {
    if (data && !isForbidden) open(data)
  }, [data, isForbidden, open])

  if (isOpen) return <>{children}</>
  return (
    <View style={s.fill}>
      <Stack.Screen options={{ headerShown: false }} />
      <State
        isMissing={id === '' || data === null}
        isForbidden={isForbidden}
        error={error}
        onRetry={() => void refetch()}
        onBack={leaveTo(fallbackHref)}
      />
    </View>
  )
}

interface StateProps {
  isMissing: boolean
  isForbidden: boolean
  error: unknown
  onRetry: () => void
  onBack: () => void
}

function State({ isMissing, isForbidden, error, onRetry, onBack }: StateProps) {
  const kind = error ? getDetailErrorKind(error) : null
  if (isMissing || kind === 'notFound') return <ListingStates kind="notFound" onBack={onBack} />
  if (isForbidden || kind === 'forbidden') {
    return <ListingStates kind="error" title="غير مصرح بالتعديل" subtitle="لا تملك صلاحية تعديل هذا الإعلان." onBack={onBack} />
  }
  if (kind === 'unauthorized') {
    return (
      <ListingStates
        kind="error"
        title="يلزم تسجيل الدخول"
        subtitle="يرجى تسجيل الدخول للمتابعة في تعديل الإعلان."
        onRetry={onRetry}
        onBack={onBack}
      />
    )
  }
  if (!kind) return <ListingStates kind="loading" onBack={onBack} />
  return <ListingStates kind={failureKindOf(error)} onRetry={onRetry} onBack={onBack} />
}

const s = StyleSheet.create({ fill: { flex: 1 } })
