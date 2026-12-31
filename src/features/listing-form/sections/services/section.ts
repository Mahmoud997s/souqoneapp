import { servicesApi } from '../../../../api/services'
import { hasMeaningfulServiceData } from '../../../../components/ui/DraftResumePrompt'
import { EMPTY_SERVICE_FORM, useServiceWizardStore } from '../../../../store/serviceWizardStore'
import type { Service } from '../../../../types/listing.types'
import type { ServiceFormData } from '../../../../types/serviceForm.types'
import { serviceListingToFormData } from '../../../../utils/listing-forms/serviceListingToFormData'
import { mapServiceToCard } from '../../../../utils/mappers'
import { placeRefs } from '../../../../utils/formValues'
import { invalidateServiceListingQueries } from '../../../../utils/query-keys/serviceQueryKeys'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { requiredFieldsOf } from '../../form/required'
import { createListingEditStore } from '../../save/editStore'
import { AD_WORDS, type ListingSection } from '../../section'
import { mapServiceBackendErrors } from './backendErrors'
import { SERVICE_FORM } from './definition'
import { SERVICE_ART } from './options'
import { buildServiceEditPayload, buildServicePayload } from './payload'
import { SERVICE_STEPS } from './steps'
import { toServiceValues } from './values'

export const useServiceEditStore = createListingEditStore<ServiceFormData, Service>(EMPTY_SERVICE_FORM, serviceListingToFormData)

export const SERVICE_SECTION: ListingSection<ServiceFormData> = {
  entityType: 'SERVICE',
  definition: SERVICE_FORM,
  steps: SERVICE_STEPS,
  required: requiredFieldsOf(SERVICE_FORM),
  draft: useServiceWizardStore,
  edit: useServiceEditStore,
  api: {
    read: async (id) => unwrapApiData(await servicesApi.getById(id)) as Service,
    create: (form, urls) => servicesApi.create(buildServicePayload(form, urls)),
    update: (id, form, urls, opened) => servicesApi.update(id, buildServiceEditPayload(form, urls, opened)),
  },
  invalidate: (client, id) => invalidateServiceListingQueries(client, id),
  mapBackendErrors: mapServiceBackendErrors,
  hasDraftData: hasMeaningfulServiceData,
  preview: (form, seller, id = 'preview') =>
    mapServiceToCard({
      ...toServiceValues(form),
      id,
      images: form.images.map((photo) => photo.uri),
      ...placeRefs(form),
      user: seller,
    }),
  draftTitle: (form) => form.title,
  filePrefix: 'service',
  art: { placeholder: SERVICE_ART, published: require('../../../../../assets/images/browse/banner-services.webp') },
  routes: { browse: '/services/browse', add: '/services/new', view: (id) => `/services/${id}` },
  words: { ...AD_WORDS, addTitle: 'إضافة خدمة', addAnother: 'أضف خدمة ثانية' },
}
