import { partsApi } from '../../../../api/parts'
import { hasMeaningfulPartData } from '../../../../components/ui/DraftResumePrompt'
import { EMPTY_PART_FORM, usePartWizardStore } from '../../../../store/partWizardStore'
import type { Part } from '../../../../types/listing.types'
import type { PartFormData } from '../../../../types/partForm.types'
import { partListingToFormData } from '../../../../utils/listing-forms/partListingToFormData'
import { mapPartToCard } from '../../../../utils/mappers'
import { invalidatePartListingQueries } from '../../../../utils/query-keys/partQueryKeys'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { requiredFieldsOf } from '../../form/required'
import { createListingEditStore } from '../../save/editStore'
import { AD_WORDS, type ListingSection } from '../../section'
import { mapPartBackendErrors } from './backendErrors'
import { PART_FORM } from './definition'
import { PART_ART } from './options'
import { buildPartEditPayload, buildPartPayload } from './payload'
import { PART_STEPS } from './steps'
import { toPartValues } from './values'

export const usePartEditStore = createListingEditStore<PartFormData, Part>(EMPTY_PART_FORM, partListingToFormData)

export const PART_SECTION: ListingSection<PartFormData> = {
  entityType: 'PART',
  definition: PART_FORM,
  steps: PART_STEPS,
  required: requiredFieldsOf(PART_FORM, ['hasWarranty']),
  draft: usePartWizardStore,
  edit: usePartEditStore,
  api: {
    read: async (id) => unwrapApiData(await partsApi.getById(id)) as Part,
    create: (form, urls) => partsApi.create(buildPartPayload(form, urls)),
    update: (id, form, urls, opened) => partsApi.update(id, buildPartEditPayload(form, urls, opened)),
  },
  invalidate: (client, id) => invalidatePartListingQueries(client, id),
  mapBackendErrors: mapPartBackendErrors,
  hasDraftData: hasMeaningfulPartData,
  preview: (form, seller, id = 'preview') =>
    mapPartToCard({
      ...toPartValues(form),
      id,
      images: form.images.map((photo) => photo.uri),
      governorateRef: { nameAr: form.governorateName },
      wilayaRef: { nameAr: form.wilayaName },
      user: seller,
    }),
  draftTitle: (form) => form.title,
  filePrefix: 'part',
  art: { placeholder: PART_ART, published: require('../../../../../assets/images/browse/banner-parts.webp') },
  routes: { browse: '/parts/browse', add: '/parts/new', view: (id) => `/parts/${id}` },
  words: { ...AD_WORDS, addTitle: 'إضافة قطعة غيار', addAnother: 'أضف قطعة ثانية' },
}
