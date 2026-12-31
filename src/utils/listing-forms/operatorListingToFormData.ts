import { normalizeOperatorEquipmentTypes } from '../../constants/operators'
import { EMPTY_OPERATOR_FORM } from '../../store/operatorWizardStore'
import type { OperatorListing } from '../../types/equipment.types'
import type { OperatorFormData } from '../../types/operatorForm.types'
import { amount, placeFromServer, typed } from './fromServer'
import { operatorFiles } from './operatorFiles'

/** A published card as the form holds it, for editing. */
export function operatorListingToFormData(raw: OperatorListing & { version?: number }): OperatorFormData {
  return {
    ...EMPTY_OPERATOR_FORM,
    ...operatorFiles(raw.profileImageUrl, raw.certifications ?? []),
    operatorType: raw.operatorType || '',
    title: raw.title || '',
    description: raw.description || '',
    experienceYears: typed(raw.experienceYears),
    equipmentTypes: normalizeOperatorEquipmentTypes(raw.equipmentTypes),
    specializations: raw.specializations || [],
    dailyRate: amount(raw.dailyRate),
    hourlyRate: amount(raw.hourlyRate),
    isPriceNegotiable: Boolean(raw.isPriceNegotiable),
    ...placeFromServer(raw, { governorate: raw.governorate, wilaya: raw.city }),
    version: raw.version,
  }
}
