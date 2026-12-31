import type { CarFormData } from '../../../../types/carForm.types'
import { validateStep, type StepValidation } from '../../validateStep'
import { CAR_FORM } from './definition'

export function validateCarStep(step: number, form: Partial<CarFormData>): StepValidation {
  return validateStep(CAR_FORM, step, form)
}

/** The first step with something wrong, for the check made right before publishing. */
export function validateAllCarStepsBeforeSubmit(
  form: CarFormData,
): { isValid: boolean; invalidStep: number | null; errors: Record<string, string> } {
  for (let step = 1; step <= 4; step++) {
    const { isValid, errors } = validateCarStep(step, form)
    if (!isValid) return { isValid, invalidStep: step, errors }
  }
  return { isValid: true, invalidStep: null, errors: {} }
}
