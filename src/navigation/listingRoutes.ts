import type { Href } from 'expo-router'
import { resolveContactEntityType } from '../utils/contactEntityType'
import { carListingToFormData } from '../utils/listing-forms/carListingToFormData'
import { CAR_WIZARD_IMAGES_STEP, useCarWizardStore } from '../store/carWizardStore'
import {
  usePartWizardStore,
  resolvePartDealType,
  type PartCategoryValue,
  type PartConditionValue,
  type WarrantyDurationValue,
  type QuantityRangeValue,
  type CompatibleVehicleType,
} from '../store/partWizardStore'
import { useServiceWizardStore } from '../store/serviceWizardStore'

export type CarDetailApiInput = Parameters<typeof carListingToFormData>[0]

export type ListingRouteEntityType =
  | 'LISTING'
  | 'BUS_LISTING'
  | 'EQUIPMENT_LISTING'
  | 'OPERATOR_LISTING'
  | 'SPARE_PART'
  | 'CAR_SERVICE'

const LISTING_ENTITY_SET = new Set<string>([
  'LISTING',
  'BUS_LISTING',
  'EQUIPMENT_LISTING',
  'OPERATOR_LISTING',
  'SPARE_PART',
  'CAR_SERVICE',
])

export function normalizeListingEntityType(
  rawType?: string | null,
  item?: object | null
): ListingRouteEntityType {
  const upper = (rawType ?? '').trim().toUpperCase()
  if (LISTING_ENTITY_SET.has(upper)) {
    return upper as ListingRouteEntityType
  }
  const resolved = resolveContactEntityType(rawType ?? undefined, item)
  if (LISTING_ENTITY_SET.has(resolved)) {
    return resolved as ListingRouteEntityType
  }
  return 'LISTING'
}

export function hrefToPath(href: Href): string {
  if (typeof href === 'string') return href
  const rawParams = href.params ?? {}
  const queryEntries: string[] = []
  let path = String(href.pathname)
  for (const [key, val] of Object.entries(rawParams)) {
    if (val === undefined || val === null) continue
    const token = `[${key}]`
    if (path.includes(token)) {
      path = path.replace(token, String(val))
    } else {
      queryEntries.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`)
    }
  }
  return queryEntries.length > 0 ? `${path}?${queryEntries.join('&')}` : path
}

/** An ad's page. `from` is what the page should know about where it was opened. */
export function detailRoute(entityType: string | null | undefined, id: string, from?: Record<string, string>): Href {
  const normalized = normalizeListingEntityType(entityType)
  const params = { id, ...from }
  switch (normalized) {
    case 'BUS_LISTING':
      return { pathname: '/buses/[id]', params }
    case 'EQUIPMENT_LISTING':
      return { pathname: '/equipment/[id]', params }
    case 'OPERATOR_LISTING':
      return { pathname: '/equipment/operators/[id]', params }
    case 'SPARE_PART':
      return { pathname: '/parts/[id]', params }
    case 'CAR_SERVICE':
      return { pathname: '/services/[id]', params }
    case 'LISTING':
    default:
      return { pathname: '/cars/[id]', params }
  }
}

/** Where an edit can open other than the wizard's first step. */
export type EditStartStep = 'images'

/** Reads the `step` route param of an edit loader; anything other than 'images' opens step 1. */
export function parseEditStartStep(raw: unknown): EditStartStep | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value === 'images' ? 'images' : undefined
}

export function editRoute(
  entityType: string | null | undefined,
  id: string,
  startAt?: EditStartStep
): Href {
  const normalized = normalizeListingEntityType(entityType)
  const stepParam = startAt ? { step: startAt } : {}
  switch (normalized) {
    case 'LISTING':
      return '/cars/new'
    case 'BUS_LISTING':
      return { pathname: '/buses/edit/[id]', params: { id, ...stepParam } }
    case 'EQUIPMENT_LISTING':
      return { pathname: '/equipment/edit/[id]', params: { id, ...stepParam } }
    case 'OPERATOR_LISTING':
      return { pathname: '/equipment/operators/edit/[id]', params: { id } }
    case 'SPARE_PART':
      return '/parts/new'
    case 'CAR_SERVICE':
      return '/services/new'
    default:
      return '/cars/new'
  }
}

export function postEntryRoute(): Href {
  return '/(modals)/post-category'
}

export function loginRoute(redirect?: string): Href {
  const trimmed = redirect?.trim()
  if (trimmed && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `/(auth)/login?redirect=${encodeURIComponent(trimmed)}`
  }
  return '/(auth)/login'
}

const PRIVATE_DETAIL_SUBPATHS = new Set(['new', 'edit', 'add', 'drafts', 'browse', 'index'])
const PRIVATE_PROFILE_SUBPATHS = new Set([
  'blocked-users',
  'change-password',
  'delete-account',
  'edit-profile',
  'favorites',
  'my-listings',
  'notifications',
  'settings',
  'subscription',
])

/**
 * Public routes that an unauthenticated deep-link visitor can view directly as a guest
 * without being bounced to login before seeing the listing.
 */
export function isPublicGuestAllowedRoute(pathname?: string | null): boolean {
  if (!pathname) return false
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '')
  const parts = clean.split('/').filter(Boolean)
  if (parts.length === 0) return false

  if (parts[0] === 's' && parts.length === 3) {
    return true
  }
  if (parts[0] === 'equipment' && parts[1] === 'operators' && parts.length === 3) {
    return !PRIVATE_DETAIL_SUBPATHS.has(parts[2])
  }
  if (
    parts.length === 2 &&
    (parts[0] === 'cars' ||
      parts[0] === 'buses' ||
      parts[0] === 'equipment' ||
      parts[0] === 'parts' ||
      parts[0] === 'services' ||
      parts[0] === 'listings')
  ) {
    return !PRIVATE_DETAIL_SUBPATHS.has(parts[1])
  }
  if (parts[0] === 'profile' && parts.length === 2) {
    return !PRIVATE_PROFILE_SUBPATHS.has(parts[1])
  }
  return false
}

export function buildListingShareUrl(entityType: string | null | undefined, id: string): string {
  const normalized = normalizeListingEntityType(entityType)
  switch (normalized) {
    case 'BUS_LISTING':
      return `https://souqoneom.com/s/bus/${id}`
    case 'EQUIPMENT_LISTING':
      return `https://souqoneom.com/s/equipment/${id}`
    case 'OPERATOR_LISTING':
      return `https://souqoneom.com/s/operator/${id}`
    case 'SPARE_PART':
      return `https://souqoneom.com/s/part/${id}`
    case 'CAR_SERVICE':
      return `https://souqoneom.com/s/service/${id}`
    case 'LISTING':
    default:
      return `https://souqoneom.com/s/car/${id}`
  }
}

export interface EditableListingPayload {
  id: string
  title?: string
  description?: string | null
  dealType?: string | null
  partCategory?: PartCategoryValue | null
  condition?: string | null
  partNumber?: string | null
  compatibleMakes?: string[]
  compatibleModels?: string[]
  yearFrom?: number | null
  yearTo?: number | null
  isOriginal?: boolean
  hasWarranty?: boolean
  warrantyDuration?: WarrantyDurationValue | null
  quantity?: QuantityRangeValue | null
  compatibleVehicleTypes?: CompatibleVehicleType[]
  price?: number | string | null
  currency?: string | null
  isPriceNegotiable?: boolean
  whatsappEnabled?: boolean
  governorateId?: number | string | null
  wilayaId?: number | string | null
  governorateRef?: { nameAr?: string | null } | null
  wilayaRef?: { nameAr?: string | null } | null
  governorate?: string | null
  city?: string | null
  latitude?: number | null
  longitude?: number | null
  images?: Array<string | { id?: string; url?: string; uri?: string }>
  serviceType?: string | null
  providerType?: string | null
  providerName?: string | null
  specializations?: string[]
  isHomeService?: boolean
  workingHoursOpen?: string | null
  workingHoursClose?: string | null
  workingDays?: string[]
  priceFrom?: number | string | null
  priceTo?: number | string | null
  website?: string | null
  address?: string | null
}

function mapPartCondition(condition?: string | null): PartConditionValue | null {
  if (condition === 'LIKE_NEW') return 'NEW'
  if (condition === 'NEW' || condition === 'USED' || condition === 'REFURBISHED') {
    return condition
  }
  return null
}

export function startEdit(
  entityType: string | null | undefined,
  item: EditableListingPayload | CarDetailApiInput,
  startAt?: EditStartStep
): Href {
  const normalized = normalizeListingEntityType(entityType, item)

  if (normalized === 'LISTING') {
    const carRaw = item as CarDetailApiInput
    const formData = carListingToFormData(carRaw)
    const carStore = useCarWizardStore.getState()
    carStore.setEditMode(carRaw.id, formData)
    if (startAt === 'images') {
      carStore.setStep(CAR_WIZARD_IMAGES_STEP)
    }
    return editRoute('LISTING', carRaw.id)
  }

  const raw = item as EditableListingPayload

  if (normalized === 'SPARE_PART') {
    usePartWizardStore.getState().setEditMode(raw.id, {
      dealType: resolvePartDealType(raw.dealType ?? undefined),
      title: raw.title ?? '',
      description: raw.description ?? '',
      partCategory: raw.partCategory ?? null,
      condition: mapPartCondition(raw.condition),
      partNumber: raw.partNumber ?? '',
      compatibleMakes: raw.compatibleMakes ?? [],
      compatibleModels: raw.compatibleModels ?? [],
      yearFrom: raw.yearFrom ?? null,
      yearTo: raw.yearTo ?? null,
      isOriginal: raw.isOriginal ?? false,
      hasWarranty: raw.hasWarranty ?? false,
      warrantyDuration: raw.warrantyDuration ?? null,
      quantity: raw.quantity ?? null,
      compatibleVehicleTypes: raw.compatibleVehicleTypes ?? [],
      price: raw.price != null ? Number(raw.price) || null : null,
      currency: 'OMR',
      isPriceNegotiable: raw.isPriceNegotiable ?? false,
      whatsappEnabled: Boolean(raw.whatsappEnabled),
      governorateId: raw.governorateId ? Number(raw.governorateId) : null,
      wilayaId: raw.wilayaId ? Number(raw.wilayaId) : null,
      governorateNameAr: raw.governorateRef?.nameAr ?? raw.governorate ?? '',
      wilayaNameAr: raw.wilayaRef?.nameAr ?? raw.city ?? '',
      latitude: raw.latitude ?? null,
      longitude: raw.longitude ?? null,
      existingImages: (raw.images ?? []).map((img) => ({
        id: typeof img === 'string' ? img : img.id ?? '',
        url: typeof img === 'string' ? img : img.url ?? '',
      })),
    })
    return editRoute('SPARE_PART', raw.id)
  }

  if (normalized === 'CAR_SERVICE') {
    useServiceWizardStore.getState().setEditMode(raw.id, {
      title: raw.title ?? '',
      description: raw.description ?? '',
      serviceType: raw.serviceType ?? null,
      providerType: raw.providerType ?? null,
      providerName: raw.providerName ?? '',
      specializations: raw.specializations ?? [],
      isHomeService: Boolean(raw.isHomeService),
      workingHoursOpen: raw.workingHoursOpen ?? null,
      workingHoursClose: raw.workingHoursClose ?? null,
      workingDays: raw.workingDays ?? [],
      priceFrom: raw.priceFrom != null ? Number(raw.priceFrom) : null,
      priceTo: raw.priceTo != null ? Number(raw.priceTo) : null,
      currency: raw.currency ?? 'OMR',
      whatsappEnabled: Boolean(raw.whatsappEnabled),
      website: raw.website ?? '',
      governorateId: raw.governorateId ? Number(raw.governorateId) : null,
      wilayaId: raw.wilayaId ? Number(raw.wilayaId) : null,
      governorateNameAr: raw.governorateRef?.nameAr ?? '',
      wilayaNameAr: raw.wilayaRef?.nameAr ?? '',
      address: raw.address ?? '',
      latitude: raw.latitude ?? null,
      longitude: raw.longitude ?? null,
      existingImages: (raw.images ?? []).map((img) => ({
        id: typeof img === 'string' ? img : img.id || img.url || '',
        url: typeof img === 'string' ? img : img.url || img.uri || '',
      })),
    })
    return editRoute('CAR_SERVICE', raw.id)
  }

  return editRoute(normalized, raw.id)
}
