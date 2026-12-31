import { listingsApi } from '../../../../api/listings'
import { hasMeaningfulCarData } from '../../../../components/ui/DraftResumePrompt'
import { CAR_BODY_IMAGES } from '../../../../constants/carBodyImages'
import { EMPTY_CAR_FORM, useCarWizardStore } from '../../../../store/carWizardStore'
import type { CarDetailApi } from '../../../../types/carDetailApi.types'
import type { CarFormData } from '../../../../types/carForm.types'
import { buildCarEditPayload, buildCarListingPayload } from '../../../../utils/cars/carWizardSubmitHelpers'
import { carListingToFormData } from '../../../../utils/listing-forms/carListingToFormData'
import { invalidateCarListingQueries } from '../../../../utils/query-keys/carQueryKeys'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { requiredFieldsOf } from '../../form/required'
import { vehicleName } from '../../form/summaries'
import { createListingEditStore } from '../../save/editStore'
import { AD_WORDS, type ListingSection } from '../../section'
import { mapCarBackendErrors } from './backendErrors'
import { CAR_FORM } from './definition'
import { carPreviewItem } from './preview'
import { CAR_STEPS } from './steps'

export const useCarEditStore = createListingEditStore<CarFormData, CarDetailApi>(EMPTY_CAR_FORM, carListingToFormData)

export const CAR_SECTION: ListingSection<CarFormData> = {
  entityType: 'CAR',
  definition: CAR_FORM,
  steps: CAR_STEPS,
  required: requiredFieldsOf(CAR_FORM, ['condition']),
  draft: useCarWizardStore,
  edit: useCarEditStore,
  api: {
    read: async (id) => unwrapApiData(await listingsApi.getById(id)) as CarDetailApi,
    create: (form, urls) => listingsApi.create(buildCarListingPayload(form, urls)),
    update: (id, form, urls, opened) => listingsApi.update(id, buildCarEditPayload(form, urls, opened)),
  },
  invalidate: (client, id) => invalidateCarListingQueries(client, id),
  mapBackendErrors: mapCarBackendErrors,
  hasDraftData: hasMeaningfulCarData,
  preview: carPreviewItem,
  draftTitle: (form) => form.title || vehicleName(form.make, form.model),
  filePrefix: 'car',
  art: { placeholder: CAR_BODY_IMAGES.SUV, published: require('../../../../../assets/images/browse/banner-cars.webp') },
  routes: { browse: '/cars/browse', add: '/cars/new', view: (id) => `/cars/${id}` },
  words: { ...AD_WORDS, addTitle: 'إضافة سيارة', addAnother: 'أضف سيارة ثانية' },
}
