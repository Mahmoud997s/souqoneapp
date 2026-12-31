type Method = 'push' | 'replace'

interface DraftState {
  isDraft: boolean
  resetForm: () => void
}

/**
 * Where a section's "add" leads: the login, its saved draft, or an empty form. The stores are read
 * through `require`, because they import this file.
 */
function openAddForm<State extends DraftState>(
  method: Method,
  section: 'cars' | 'parts' | 'services' | 'buses' | 'equipment',
  readDraft: () => State,
  hasDraft: (state: State) => boolean,
): void {
  const { router } = require('expo-router')
  const { useAuthStore } = require('../../store/authStore')
  if (!useAuthStore.getState().user) {
    const { loginRoute } = require('../../navigation/listingRoutes')
    router[method](loginRoute())
    return
  }

  const draft = readDraft()
  if (hasDraft(draft)) {
    router[method](`/${section}/drafts`)
    return
  }
  draft.resetForm()
  router[method](`/${section}/new`)
}

/**
 * Meaningful data definition for carWizardStore
 * A draft is meaningful if it has more than just empty strings in its core fields.
 */
export function hasMeaningfulCarData(state: any): boolean {
  if (!state || !state.formData) return false
  
  const data = state.formData
  if (data.title || data.price || data.description || data.brandId || data.model || (data.images && data.images.length > 0)) {
    return true
  }

  return false
}

export function navigateToCarForm(method: Method = 'push'): void {
  openAddForm(method, 'cars', () => require('../../store/carWizardStore').useCarWizardStore.getState(), (state) => state.isDraft && hasMeaningfulCarData(state))
}

/**
 * Meaningful data definition for partWizardStore
 * A draft is meaningful if step > 1 or title is filled or images exist.
 */
export function hasMeaningfulPartData(state: any): boolean {
  if (!state || !state.formData) return false

  if (state.currentStep > 1) return true

  const data = state.formData
  if (
    (data.title && data.title.trim().length > 0) ||
    (data.images && data.images.length > 0) ||
    (data.description && data.description.trim().length > 0) ||
    data.price ||
    data.partNumber
  ) {
    return true
  }

  return false
}

export function navigateToPartForm(method: Method = 'push'): void {
  openAddForm(method, 'parts', () => require('../../store/partWizardStore').usePartWizardStore.getState(), hasMeaningfulPartData)
}

/**
 * Meaningful data definition for serviceWizardStore
 * A draft is meaningful if step > 1 or title is filled or images exist or providerName / description / serviceType are filled.
 */
export function hasMeaningfulServiceData(state: any): boolean {
  if (!state || !state.formData) return false

  if (state.currentStep > 1) return true

  const data = state.formData
  if (
    (data.title && data.title.trim().length > 0) ||
    (data.images && data.images.length > 0) ||
    (data.description && data.description.trim().length > 0) ||
    (data.providerName && data.providerName.trim().length > 0) ||
    Boolean(data.serviceType) ||
    Boolean(data.priceFrom)
  ) {
    return true
  }

  return false
}

export function navigateToServiceForm(method: Method = 'push'): void {
  openAddForm(method, 'services', () => require('../../store/serviceWizardStore').useServiceWizardStore.getState(), hasMeaningfulServiceData)
}

/**
 * Meaningful data definition for busWizardStore
 * A draft is meaningful if step > 1 or title is filled or images exist or make/model/price/contractClient are filled.
 */
export function hasMeaningfulBusData(state: any): boolean {
  if (!state || !state.formData) return false

  if (state.currentStep > 1) return true

  const data = state.formData
  if (
    (data.title && data.title.trim().length > 0) ||
    (data.images && data.images.length > 0) ||
    (data.description && data.description.trim().length > 0) ||
    (data.make && data.make.trim().length > 0) ||
    (data.model && data.model.trim().length > 0) ||
    (data.price && data.price.trim().length > 0) ||
    (data.dailyPrice && data.dailyPrice.trim().length > 0) ||
    (data.monthlyPrice && data.monthlyPrice.trim().length > 0) ||
    (data.contractClient && data.contractClient.trim().length > 0)
  ) {
    return true
  }

  return false
}

export function navigateToBusForm(method: Method = 'push'): void {
  openAddForm(method, 'buses', () => require('../../store/busWizardStore').useBusWizardStore.getState(), hasMeaningfulBusData)
}

/**
 * Meaningful data definition for equipmentWizardStore
 * Only verified real fields from EquipmentFormData
 */
export function hasMeaningfulEquipmentData(state: any): boolean {
  if (!state || !state.formData) return false
  const d = state.formData

  if (state.currentStep > 1) return true

  if (d.title && d.title.trim().length > 0) return true
  if (d.equipmentType && d.equipmentType.trim().length > 0) return true
  if (d.description && d.description.trim().length > 0) return true
  if (d.make && d.make.trim().length > 0) return true
  if (d.model && d.model.trim().length > 0) return true
  if (d.price && Number(d.price) > 0) return true
  if (d.dailyPrice && Number(d.dailyPrice) > 0) return true
  if (d.monthlyPrice && Number(d.monthlyPrice) > 0) return true
  if (d.budgetMax && Number(d.budgetMax) > 0) return true
  if (d.governorateId) return true
  if (d.wilayaId) return true
  if (d.images && d.images.length > 0) return true
  if (d.features && d.features.length > 0) return true

  return false
}

export function navigateToEquipmentForm(method: Method = 'push'): void {
  openAddForm(method, 'equipment', () => require('../../store/equipmentWizardStore').useEquipmentWizardStore.getState(), hasMeaningfulEquipmentData)
}

/**
 * Meaningful data definition for operatorWizardStore
 * A draft is meaningful if step > 1 or any core operator field has been entered.
 */
export function hasMeaningfulOperatorData(state: {
  currentStep?: number
  formData?: {
    title?: string
    description?: string
    experienceYears?: string
    equipmentTypes?: unknown[]
    specializations?: unknown[]
    certifications?: unknown[]
    dailyRate?: string
    hourlyRate?: string
    governorateId?: number | null
    wilayaId?: number | null
    images?: unknown[]
  }
} | null | undefined): boolean {
  if (!state || !state.formData) return false

  if ((state.currentStep ?? 1) > 1) return true

  const d = state.formData
  if (d.title && d.title.trim().length > 0) return true
  if (d.description && d.description.trim().length > 0) return true
  if (d.experienceYears && d.experienceYears.trim().length > 0) return true
  if (d.dailyRate && d.dailyRate.trim().length > 0) return true
  if (d.hourlyRate && d.hourlyRate.trim().length > 0) return true
  if (Array.isArray(d.images) && d.images.length > 0) return true
  if (Array.isArray(d.equipmentTypes) && d.equipmentTypes.length > 0) return true
  if (Array.isArray(d.specializations) && d.specializations.length > 0) return true
  if (Array.isArray(d.certifications) && d.certifications.length > 0) return true
  if (d.governorateId != null) return true
  if (d.wilayaId != null) return true

  return false
}
