import type { ServiceDetailResponse } from '../../../../types/serviceDetailResponse.types'
import type { ServiceDetailViewModel } from '../../../../types/serviceDetailViewModel.types'
import { getServiceSpecializationLabel, PROVIDER_TYPES, SERVICE_TYPES } from '../../../../constants/services'
import { formatWorkingDays } from '../../../../utils/workingTime'
import { formatServicePrice, sanitizeWebsiteUrl } from './serviceFormatters'
import { formatRelativeTimeAr } from '../../../../utils/timeAgo'
import { mapDetailLocation } from './mapDetailLocation'
import { parseListingStatus } from '../../../../utils/listing-detail/listingStatus'
import { sellerOf, textOf } from './mapShared'

/** The service's answer as its page reads it. */
export function mapServiceDetailViewModel(raw: ServiceDetailResponse, now?: Date): ServiceDetailViewModel {
  const serviceType = raw.serviceType || 'OTHER_SERVICE'
  const providerType = raw.providerType ?? undefined
  const images = (raw.images ?? []).flatMap(({ id, url }, order) =>
    textOf(url) ? [{ id, url, order, isPrimary: order === 0 }] : [],
  )
  return {
    id: raw.id || '',
    version: raw.version ?? 1,
    status: parseListingStatus(raw.status),
    title: textOf(raw.title) ?? 'خدمة سيارات',
    description: (raw.description || '').trim(),
    serviceTypeLabel: SERVICE_TYPES.find((t) => t.id === serviceType)?.label ?? serviceType,
    providerTypeLabel: PROVIDER_TYPES.find((p) => p.id === providerType)?.label ?? providerType,
    providerName: textOf(raw.providerName),
    isHomeService: Boolean(raw.isHomeService),
    specializations: (raw.specializations ?? []).flatMap((s) => {
      const name = textOf(s)
      return name ? [getServiceSpecializationLabel(name)] : []
    }),
    price: { ...formatServicePrice(raw.priceFrom, raw.priceTo, raw.currency ?? 'OMR'), isNegotiable: false },
    workingHours: {
      days: formatWorkingDays(raw.workingDays),
      open: textOf(raw.workingHoursOpen) ?? null,
      close: textOf(raw.workingHoursClose) ?? null,
    },
    images,
    location: { ...mapDetailLocation(raw), address: textOf(raw.address) },
    website: sanitizeWebsiteUrl(raw.website ?? undefined),
    seller: sellerOf({ ...raw.user, id: raw.user?.id ?? raw.userId }, textOf(raw.providerName) ?? 'مقدم الخدمة'),
    whatsappEnabled: Boolean(raw.whatsappEnabled),
    postedAtLabel: formatRelativeTimeAr(raw.createdAt, now),
    viewCount: raw.viewCount ?? 0,
  }
}
