import { busesApi } from '../../../../api/buses'
import { hasMeaningfulBusData } from '../../../../components/ui/DraftResumePrompt'
import { EMPTY_BUS_FORM, useBusWizardStore } from '../../../../store/busWizardStore'
import type { BusFormData } from '../../../../types/busForm.types'
import type { BusDetailApi } from '../../../../types/busDetailApi.types'
import { busListingToFormData } from '../../../../utils/listing-forms/busListingToFormData'
import { mapBusToCard } from '../../../../utils/mappers'
import { invalidateBusListingQueries } from '../../../../utils/query-keys/busQueryKeys'
import { placeRefs } from '../../../../utils/formValues'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { requiredFieldsOf } from '../../form/required'
import { vehicleName } from '../../form/summaries'
import { createListingEditStore } from '../../save/editStore'
import { AD_WORDS, type ListingSection } from '../../section'
import { mapBusBackendErrors } from './backendErrors'
import { BUS_FORM } from './definition'
import { BUS_ART } from './options'
import { buildBusEditPayload, buildBusPayload } from './payload'
import { BUS_STEPS } from './steps'
import { toBusValues } from './values'

export const useBusEditStore = createListingEditStore<BusFormData, BusDetailApi>(EMPTY_BUS_FORM, busListingToFormData)

export const BUS_SECTION: ListingSection<BusFormData> = {
  entityType: 'BUS',
  definition: BUS_FORM,
  steps: BUS_STEPS,
  required: requiredFieldsOf(BUS_FORM, ['condition', 'hasContract']),
  draft: useBusWizardStore,
  edit: useBusEditStore,
  api: {
    read: async (id) => unwrapApiData(await busesApi.getById(id)) as BusDetailApi,
    create: (form, urls) => busesApi.create(buildBusPayload(form, urls)),
    update: (id, form, urls, opened) => busesApi.update(id, buildBusEditPayload(form, urls, opened)),
  },
  invalidate: (client, id) => invalidateBusListingQueries(client, id),
  mapBackendErrors: mapBusBackendErrors,
  hasDraftData: hasMeaningfulBusData,
  preview: (form, seller, id = 'preview') =>
    mapBusToCard({
      ...toBusValues(form),
      id,
      images: form.images.map((photo) => photo.uri),
      ...placeRefs(form),
      user: seller,
    }),
  draftTitle: (form) => form.title || vehicleName(form.make, form.model),
  filePrefix: 'bus',
  art: { placeholder: BUS_ART, published: require('../../../../../assets/images/browse/banner-buses.webp') },
  routes: { browse: '/buses/browse', add: '/buses/new', view: (id) => `/buses/${id}` },
  words: { ...AD_WORDS, addTitle: 'إضافة باص', addAnother: 'أضف باص ثاني' },
}
