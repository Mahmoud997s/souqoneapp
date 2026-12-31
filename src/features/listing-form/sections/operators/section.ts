import { equipmentApi } from '../../../../api/equipment'
import { hasMeaningfulOperatorData } from '../../../../components/ui/DraftResumePrompt'
import { operatorAvailabilityLabel } from '../../../../constants/operators'
import { EMPTY_OPERATOR_FORM, useOperatorWizardStore } from '../../../../store/operatorWizardStore'
import type { OperatorListing } from '../../../../types/equipment.types'
import type { OperatorFormData } from '../../../../types/operatorForm.types'
import { operatorListingToFormData } from '../../../../utils/listing-forms/operatorListingToFormData'
import { mapOperatorToCard } from '../../../../utils/mappers'
import { invalidateOperatorListingQueries } from '../../../../utils/query-keys/operatorQueryKeys'
import { placeRefs } from '../../../../utils/formValues'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { requiredFieldsOf } from '../../form/required'
import { createListingEditStore } from '../../save/editStore'
import { AD_WORDS, type ListingSection } from '../../section'
import { mapOperatorBackendErrors } from './backendErrors'
import { OPERATOR_FORM } from './definition'
import { OPERATOR_ART } from './options'
import { buildOperatorEditPayload, buildOperatorPayload } from './payload'
import { OPERATOR_STEPS } from './steps'
import { portraitOf, toOperatorValues } from './values'

export const useOperatorEditStore = createListingEditStore<OperatorFormData, OperatorListing>(
  EMPTY_OPERATOR_FORM,
  operatorListingToFormData,
  // A card says whether its owner is free for work.
  (card) => operatorAvailabilityLabel(card.isAvailableForWork),
)

export const OPERATOR_SECTION: ListingSection<OperatorFormData> = {
  entityType: 'OPERATOR',
  definition: OPERATOR_FORM,
  steps: OPERATOR_STEPS,
  skipsReview: true,
  required: requiredFieldsOf(OPERATOR_FORM),
  draft: useOperatorWizardStore,
  edit: useOperatorEditStore,
  api: {
    read: async (id) => unwrapApiData(await equipmentApi.getOperatorById(id)) as OperatorListing,
    create: (form, urls) => equipmentApi.createOperator(buildOperatorPayload(form, urls)),
    update: (id, form, urls, opened) => equipmentApi.updateOperator(id, buildOperatorEditPayload(form, urls, opened)),
  },
  invalidate: (client, id) => invalidateOperatorListingQueries(client, id),
  mapBackendErrors: mapOperatorBackendErrors,
  hasDraftData: hasMeaningfulOperatorData,
  preview: (form, seller, id = 'preview') =>
    mapOperatorToCard({
      ...toOperatorValues(form),
      id,
      isAvailableForWork: true,
      ...placeRefs(form),
      user: seller,
    }),
  draftTitle: (form) => form.title,
  cover: (form) => portraitOf(form.images)?.uri,
  filePrefix: 'operator',
  art: { placeholder: OPERATOR_ART, published: require('../../../../../assets/images/browse/banner-operators.webp') },
  routes: {
    browse: '/equipment/operators/browse',
    add: '/equipment/operators/add',
    view: (id) => `/equipment/operators/${id}`,
  },
  words: {
    ...AD_WORDS,
    addTitle: 'بطاقة مشغل',
    submit: 'انشر بطاقتي',
    editTitle: 'تعديل البطاقة',
    previewTitle: 'شكل بطاقتك',
    published: 'بطاقتك صارت منشورة',
    view: 'شوف بطاقتك',
    preview: 'شوف شكل البطاقة',
    previewNoun: 'بطاقتك',
  },
}
