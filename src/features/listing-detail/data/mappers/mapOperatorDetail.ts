import type {
  OperatorDetailApi,
  OperatorPendingDeletionApi,
} from '../../../../types/operatorDetailApi.types'
import type {
  OperatorCertificationItem,
  OperatorDetailViewModel,
  OperatorEquipmentTypeChip,
  OperatorPendingDeletionView,
  OperatorRatesView,
} from '../../../../types/operatorDetailViewModel.types'
import type { EquipmentType } from '../../../../types/equipment.types'
import {
  getOperatorTypeLabel,
  getEquipmentTypeLabel,
  EQUIPMENT_TYPES,
} from '../../../../utils/equipment-mappers'
import { normalizeOperatorEquipmentType } from '../../../../constants/operators'
import { PRICE_ON_REQUEST, currencySymbol } from '../../../../utils/numberFormat'
import { formatNumberWestern, parseDecimal } from '../../../../utils/listing-detail/formatters'
import { formatRelativeTimeAr } from '../../../../utils/timeAgo'
import { stripMarkdown } from './stripMarkdown'
import { mapDetailLocation } from './mapDetailLocation'
import { sellerOf, stringsOf } from './mapShared'
import { parseListingStatus } from '../../../../utils/listing-detail/listingStatus'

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
  return stringsOf(certs).map((item, idx) => {
    const isUrl = item.startsWith('http://') || item.startsWith('https://') || item.startsWith('/')
    if (isUrl) return { key: `cert-doc-${idx}`, label: `شهادة مهنية ${idx + 1}`, imageUrl: item }
    return { key: `cert-text-${idx}`, label: item }
  })
}

export function isKnownEquipmentType(type: string): type is EquipmentType {
  return Object.prototype.hasOwnProperty.call(EQUIPMENT_TYPES, type)
}

/** A canonical type, a legacy Arabic label of one, or words we don't know, which are shown as they came. */
function chipOf(type: string): OperatorEquipmentTypeChip {
  const code = isKnownEquipmentType(type) ? type : normalizeOperatorEquipmentType(type)
  return code
    ? { value: code, label: getEquipmentTypeLabel(code) }
    : { value: 'OTHER_EQUIPMENT', label: getEquipmentTypeLabel(type) }
}

function mapEquipmentTypes(types?: unknown[] | null): OperatorEquipmentTypeChip[] {
  const chips = stringsOf(types).map(chipOf)
  return [...new Map(chips.map((chip) => [`${chip.value}::${chip.label}`, chip])).values()]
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

  const specializations = stringsOf(raw.specializations)

  const equipmentTypes = mapEquipmentTypes(raw.equipmentTypes)
  const certifications = mapCertifications(raw.certifications)
  const rates = mapRates(raw)
  const seller = sellerOf(raw.user, 'مشغل معتمد')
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
