import { WORKING_DAYS_AR } from '../../constants/services'
import type { Service } from '../../types/listing.types'
import type { ServiceFormData } from '../../types/serviceForm.types'
import { formatWorkingDays, normalizeArabicDayName } from '../workingTime'
import { amount, placeFromServer } from './fromServer'

/** The stored days in the spelling the form and the server take, whatever spelling they were saved in. */
function daysOf(stored: string[] | undefined) {
  const named = new Set(formatWorkingDays(stored))
  return WORKING_DAYS_AR.filter((day) => named.has(normalizeArabicDayName(day)!))
}

const hoursOf = (service: Service) => ({
  workingDays: daysOf(service.workingDays),
  workingHoursOpen: service.workingHoursOpen ?? '',
  workingHoursClose: service.workingHoursClose ?? '',
})

/** A published service as the form edits it. */
export function serviceListingToFormData(service: Service): ServiceFormData {
  return {
    serviceType: service.serviceType ?? '',
    providerType: service.providerType ?? '',
    providerName: service.providerName ?? '',
    images: (service.images ?? []).filter((image) => Boolean(image.url)).map((image) => ({ uri: image.url })),
    title: service.title ?? '',
    description: service.description ?? '',
    specializations: service.specializations ?? [],
    isHomeService: Boolean(service.isHomeService),
    ...hoursOf(service),
    priceFrom: amount(service.priceFrom),
    priceTo: amount(service.priceTo),
    address: service.address ?? '',
    website: service.website ?? '',
    ...placeFromServer(service, { governorate: service.governorate, wilaya: service.city }),
    version: service.version,
  }
}
