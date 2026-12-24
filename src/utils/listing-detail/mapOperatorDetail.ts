import type {
  OperatorDetailApi,
  OperatorDetailApiSeller,
  OperatorPendingDeletionApi,
} from '../../types/operatorDetailApi.types'
import type {
  OperatorCertificationItem,
  OperatorDetailViewModel,
  OperatorEquipmentTypeChip,
  OperatorPendingDeletionView,
  OperatorRatesView,
} from '../../types/operatorDetailViewModel.types'
import type { SellerView } from '../../types/listingDetail.types'
import type { EquipmentType } from '../../types/equipment.types'
import {
  getOperatorTypeLabel,
  getEquipmentTypeLabel,
  EQUIPMENT_TYPES,
} from '../equipment-mappers'
import { normalizeOperatorEquipmentType } from '../../constants/operators'
import { PRICE_ON_REQUEST, currencySymbol } from '../numberFormat'
import {
  formatMemberSince,
  formatNumberWestern,
  formatRelativeTimeAr,
  parseDecimal,
} from './formatters'
import { stripMarkdown } from './stripMarkdown'
import { mapDetailLocation } from './mapDetailLocation'
import { parseListingStatus } from './listingStatus'

/**
 * Maps seller info into a safe UI view model.
 */
function mapSeller(user?: OperatorDetailApiSeller | null): SellerView {
  const id = user?.id ? String(user.id) : ''
  const username = user?.username || 'مشغل معتمد'
  const name = user?.displayName?.trim() || username
  const isVerified = Boolean(user?.isVerified)
  const memberSinceLabel = user?.createdAt
    ? formatMemberSince(user.createdAt)
    : 'عضو في سوق ون'

  return {
    id,
    name,
    username,
    avatarUrl: user?.avatarUrl || undefined,
    isVerified,
    memberSinceLabel,
    accountType: undefined,
  }
}

/** A rate the operator gave: nothing and zero are both no rate. */
function positiveRate(value: unknown): number | undefined {
  const amount = parseDecimal(value)
  return amount !== undefined && amount > 0 ? amount : undefined
}

/**
 * Maps rates view:
 * - daily rate is primary
 * - hourly rate is secondary
 * - strictly avoids "0 ر.ع" (uses PRICE_ON_REQUEST when no rate is present)
 */
function mapRates(raw: OperatorDetailApi): OperatorRatesView {
  const currency = currencySymbol(raw.currency)
  const isNegotiable = Boolean(raw.isPriceNegotiable)

  const dailyRate = positiveRate(raw.dailyRate)
  const hourlyRate = positiveRate(raw.hourlyRate)
  const written = [
    dailyRate === undefined ? '' : `${formatNumberWestern(dailyRate)} ${currency} / يوم`,
    hourlyRate === undefined ? '' : `${formatNumberWestern(hourlyRate)} ${currency} / ساعة`,
  ].filter(Boolean)

  return { dailyRate, hourlyRate, currency, isNegotiable, primaryLabel: written.join(' • ') || PRICE_ON_REQUEST }
}

/**
 * Maps certifications:
 * String items starting with http or / are considered image URLs/documents;
 * other strings are text certificate titles.
 */
function mapCertifications(certs?: string[] | null): OperatorCertificationItem[] {
  if (!Array.isArray(certs) || certs.length === 0) return []

  return certs
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0)
    .map((item, idx) => {
      const isUrl = item.startsWith('http://') || item.startsWith('https://') || item.startsWith('/')
      if (isUrl) {
        return { key: `cert-doc-${idx}`, label: `شهادة مهنية ${idx + 1}`, imageUrl: item }
      }
      return { key: `cert-text-${idx}`, label: item }
    })
}

export function isKnownEquipmentType(type: string): type is EquipmentType {
  return Object.prototype.hasOwnProperty.call(EQUIPMENT_TYPES, type)
}

/**
 * Maps equipment types into chip items with Arabic labels.
 * Normalizes legacy Arabic labels to canonical EquipmentType codes,
 * and preserves any non-empty unrecognized backend string for display rather than dropping it silently.
 */
function mapEquipmentTypes(types?: unknown[] | null): OperatorEquipmentTypeChip[] {
  if (!Array.isArray(types) || types.length === 0) return []

  const result: OperatorEquipmentTypeChip[] = []
  const seen = new Set<string>()
  for (const t of types) {
    if (typeof t !== 'string') continue
    const trimmed = t.trim()
    if (!trimmed) continue

    let chip: OperatorEquipmentTypeChip
    if (isKnownEquipmentType(trimmed)) {
      chip = {
        value: trimmed,
        label: getEquipmentTypeLabel(trimmed),
      }
    } else {
      const normalizedCode = normalizeOperatorEquipmentType(trimmed)
      if (normalizedCode) {
        chip = {
          value: normalizedCode,
          label: getEquipmentTypeLabel(normalizedCode),
        }
      } else {
        chip = {
          value: 'OTHER_EQUIPMENT',
          label: getEquipmentTypeLabel(trimmed),
        }
      }
    }

    const dedupeKey = `${chip.value}::${chip.label}`
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey)
      result.push(chip)
    }
  }
  return result
}

/**
 * Maps pending deletion request (only present for owner).
 */
function mapPendingDeletion(request?: OperatorPendingDeletionApi | null): OperatorPendingDeletionView | null {
  if (!request || !request.id) return null

  return {
    id: String(request.id),
    requestedAt: request.createdAt,
    requestedAtLabel: formatRelativeTimeAr(request.createdAt),
    status: request.status || 'PENDING',
  }
}

/**
 * Pure mapper from backend OperatorDetailApi payload to OperatorDetailViewModel.
 */
export function mapOperatorDetail(raw: OperatorDetailApi): OperatorDetailViewModel {
  const cleanTitle = (raw.title || '').trim() || 'مشغل معدات'
  const cleanDescription = raw.description ? stripMarkdown(raw.description) : ''

  const operatorTypeLabel = getOperatorTypeLabel(raw.operatorType)
  const experienceYears = typeof raw.experienceYears === 'number' && !isNaN(raw.experienceYears)
    ? raw.experienceYears
    : undefined

  const specializations = Array.isArray(raw.specializations)
    ? raw.specializations.map((s) => (typeof s === 'string' ? s.trim() : '')).filter((s) => s.length > 0)
    : []

  const equipmentTypes = mapEquipmentTypes(raw.equipmentTypes)
  const certifications = mapCertifications(raw.certifications)
  const rates = mapRates(raw)
  const seller = mapSeller(raw.user)
  const location = mapDetailLocation(raw)
  const pendingDeletion = mapPendingDeletion(raw.pendingDeletionRequest)

  const postedAtLabel = formatRelativeTimeAr(raw.createdAt)

  return {
    id: String(raw.id),
    title: cleanTitle,
    description: cleanDescription,
    operatorTypeLabel,
    specializations,
    experienceYears,
    equipmentTypes,
    certifications,
    rates,
    profileImageUrl: raw.profileImageUrl || undefined,
    seller,
    location,
    whatsappEnabled: Boolean(raw.whatsappEnabled),
    isAvailableForWork: raw.isAvailableForWork,
    viewCount: typeof raw.viewCount === 'number' && !isNaN(raw.viewCount) ? raw.viewCount : 0,
    postedAtLabel,
    status: parseListingStatus(raw.status),
    isOnline: Boolean(raw.isOnline),
    averageRating: raw.averageRating ?? null,
    reviewCount: raw.reviewCount ?? 0,
    pendingDeletion,
  }
}
