import { equipmentApi } from '../../../../api/equipment'
import { hasMeaningfulEquipmentData } from '../../../../components/ui/DraftResumePrompt'
import { getEquipmentMakeLabel } from '../../../../constants/equipmentMakes'
import { EMPTY_EQUIPMENT_FORM, useEquipmentWizardStore } from '../../../../store/equipmentWizardStore'
import type { EquipmentDetailApi } from '../../../../types/equipmentDetailApi.types'
import type { EquipmentFormData } from '../../../../types/equipmentForm.types'
import { equipmentListingToFormData } from '../../../../utils/listing-forms/equipmentListingToFormData'
import { mapEquipmentToCard } from '../../../../utils/mappers'
import { invalidateEquipmentListingQueries } from '../../../../utils/query-keys/equipmentQueryKeys'
import { unwrapApiData } from '../../../../utils/unwrapApiData'
import { requiredFieldsOf } from '../../form/required'
import { createListingEditStore } from '../../save/editStore'
import { AD_WORDS, type ListingSection } from '../../section'
import { mapEquipmentBackendErrors } from './backendErrors'
import { EQUIPMENT_FORM } from './definition'
import { EQUIPMENT_ART } from './options'
import { buildEquipmentEditPayload, buildEquipmentPayload } from './payload'
import { EQUIPMENT_STEPS } from './steps'
import { toEquipmentValues } from './values'

export const useEquipmentEditStore = createListingEditStore<EquipmentFormData, EquipmentDetailApi>(
  EMPTY_EQUIPMENT_FORM,
  equipmentListingToFormData,
)

export const EQUIPMENT_SECTION: ListingSection<EquipmentFormData> = {
  entityType: 'EQUIPMENT',
  definition: EQUIPMENT_FORM,
  steps: EQUIPMENT_STEPS,
  required: requiredFieldsOf(EQUIPMENT_FORM),
  draft: useEquipmentWizardStore,
  edit: useEquipmentEditStore,
  api: {
    read: async (id) => unwrapApiData(await equipmentApi.getById(id)) as EquipmentDetailApi,
    create: (form, urls) => equipmentApi.create(buildEquipmentPayload(form, urls)),
    update: (id, form, urls, opened) => equipmentApi.update(id, buildEquipmentEditPayload(form, urls, opened)),
  },
  invalidate: (client, id) => invalidateEquipmentListingQueries(client, id),
  mapBackendErrors: mapEquipmentBackendErrors,
  hasDraftData: hasMeaningfulEquipmentData,
  preview: (form, seller, id = 'preview') =>
    mapEquipmentToCard({
      ...toEquipmentValues(form),
      id,
      images: form.images.map((photo) => photo.uri),
      governorateRef: { nameAr: form.governorateName },
      wilayaRef: { nameAr: form.wilayaName },
      user: seller,
    }),
  draftTitle: (form) => form.title || [getEquipmentMakeLabel(form.make), form.model].filter(Boolean).join(' '),
  filePrefix: 'equip',
  art: { placeholder: EQUIPMENT_ART, published: require('../../../../../assets/images/browse/banner-equipment.webp') },
  routes: { browse: '/equipment/browse', add: '/equipment/new', view: (id) => `/equipment/${id}` },
  words: { ...AD_WORDS, addTitle: 'إضافة معدة', addAnother: 'أضف معدة ثانية' },
}
