import { useCarWizardStore } from '../../../../store/carWizardStore'
import type { CarFormData } from '../../../../types/carForm.types'
import type { FormBinding } from '../../form/context'

export const carBinding: FormBinding = {
  useValue: (select) => useCarWizardStore((state) => select(state.formData)),
  getValues: () => useCarWizardStore.getState().formData,
  set: (patch) => useCarWizardStore.getState().updateFields(patch as Partial<CarFormData>),
}
