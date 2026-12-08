import { useEffect } from 'react'
import { useLocalSearchParams, useRouter, type Href } from 'expo-router'
import { detailRoute } from '../../../src/navigation/listingRoutes'

const SHARE_TYPE_TO_ENTITY = {
  car: 'LISTING',
  bus: 'BUS_LISTING',
  equipment: 'EQUIPMENT_LISTING',
  operator: 'OPERATOR_LISTING',
  part: 'SPARE_PART',
  service: 'CAR_SERVICE',
} as const

const SAFE_SHARE_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/
const FALLBACK_ROUTE: Href = '/(tabs)'

function pickParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw.trim() : ''
}

export function resolveShareRedirectTarget(
  rawType: string | string[] | undefined,
  rawId: string | string[] | undefined
): Href {
  const typeKey = pickParam(rawType).toLowerCase()
  const id = pickParam(rawId)
  if (!SAFE_SHARE_ID_REGEX.test(id)) {
    return FALLBACK_ROUTE
  }
  const entityType = SHARE_TYPE_TO_ENTITY[typeKey as keyof typeof SHARE_TYPE_TO_ENTITY]
  if (!entityType) {
    return FALLBACK_ROUTE
  }
  return detailRoute(entityType, id)
}

export default function ShareDeepLinkRedirectScreen() {
  const router = useRouter()
  const { type, id } = useLocalSearchParams<{
    type?: string | string[]
    id?: string | string[]
  }>()

  const target = resolveShareRedirectTarget(type, id)

  useEffect(() => {
    router.replace(target)
  }, [router, target])

  return null
}
