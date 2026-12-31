import type { CarFormData } from '../../../../types/carForm.types'
import { validateStep, type StepValidation } from '../../validateStep'
import { CAR_FIELD_STEP_MAP, CAR_FORM } from './definition'

const LAST_STEP = Math.max(...Object.values(CAR_FIELD_STEP_MAP))

export function validateCarStep(step: number, form: Partial<CarFormData>): StepValidation {
  return validateStep(CAR_FORM, step, form)
}

/** The first step with something wrong, for the check made right before publishing. */
export function validateAllCarStepsBeforeSubmit(
  form: CarFormData,
): { isValid: boolean; invalidStep: number | null; errors: Record<string, string> } {
  for (let step = 1; step <= LAST_STEP; step++) {
    const { isValid, errors } = validateCarStep(step, form)
    if (!isValid) return { isValid, invalidStep: step, errors }
  }
  return { isValid: true, invalidStep: null, errors: {} }
}
